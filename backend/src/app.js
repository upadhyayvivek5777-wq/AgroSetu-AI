const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const db = require('./db');
const { schemes } = require('./data');
const logic = require('./services/logic');
const { financeReportPdf } = require('./services/reportPdf');
const mandiPrices = require('./services/mandiPrices');
const ext = require('./services/external');
const googleAuth = require('./services/googleAuth');
const { googleClientId } = require('./googleConfig');
const INDIA_LOCATIONS = require('./indiaLocations.json');
function checkStateDistrict(state, district) { if (state && !INDIA_LOCATIONS[state]) return 'Sahi rajya chunein / Select a valid state'; if (district && state && !INDIA_LOCATIONS[state].includes(district)) return 'Ye jila is rajya me nahi hai, sahi jila chunein / District does not belong to selected state'; if (district && !state) return 'Pehle rajya chunein, fir jila / Select state first'; return null; }

const app = express();
app.use(express.json({ limit: '6mb' }));
app.use((req, res, next) => { // CORS: localhost aur 127.0.0.1 dono chalenge (Windows par dono alag maane jate hain)
  const origin = req.headers.origin || '';
  const localOrigin = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  res.setHeader('Access-Control-Allow-Origin', localOrigin ? origin : (process.env.CORS_ORIGIN || 'http://localhost:5173'));
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
const SECRET = () => process.env.JWT_SECRET || 'agrosetu-dev-secret-change-in-production';
const wrap = (fn) => (req, res) => fn(req, res).catch(e => {
  const status = e.status || 500;
  // Sirf asli server error (500+) par "fail" log hoga. Duplicate email
  // (409), purana record (404), galat password (401) jaise expected jawab
  // fail nahi hain — unpar "fail" likhne se test output me test fail
  // lagta tha, jabki test pass hota tha. Password/token/body kabhi log nahi.
  if (status >= 500) console.warn(`⚠️ AgroSetu AI fail: ${req.method} ${req.originalUrl} | status: ${status} | ${e.message || 'Server error'}`);
  res.status(status).json({ error: e.message || 'Server error' });
});
const bad = (msg, status = 400) => Object.assign(new Error(msg), { status });
async function audit(actorId, action, entity, entityId, summary) { try { await db.insert('AuditLog', { actorId, action, entity, entityId: String(entityId || ''), summary }); } catch {} }
async function notify(userId, type, title, message, dedupeKey) {
  if (dedupeKey && (await db.find('Notification', { userId })).some(n => n.dedupeKey === dedupeKey && !n.read)) return;
  await db.insert('Notification', { userId, type, title, message, read: false, dedupeKey: dedupeKey || '' });
}
const revokedTokens = new Set(); // logout/session invalidation (in-memory; restart clears)
async function auth(req, res, next) {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) return res.status(401).json({ error: 'Pehle login karo. / Login required.' });
  try { req.user = jwt.verify(h.slice(7), SECRET()); req.token = h.slice(7); }
  catch { return res.status(401).json({ error: 'Purana login khatm ho gaya hai. Dobara login karo. / Session expired, please login again.' }); }
  if (req.user.jti && revokedTokens.has(req.user.jti)) return res.status(401).json({ error: 'Purana login khatm ho gaya hai. Dobara login karo. / Session logged out, please login again.' });
  // Backend restart ya database badalne ke baad purane token ka user
  // database me nahi hota. Aise token se aage badhne par har page par
  // "jankari nahi mili" aata tha; ab saaf jawab milta hai: dobara login.
  try {
    const existing = await db.getById('User', req.user.id);
    if (existing && (req.user.tv || 0) !== (existing.tokenVersion || 0)) {
      return res.status(401).json({ error: 'Password badal gaya hai. Dobara login karo. / Password changed, please login again.' });
    }
    if (!existing) {
      return res.status(401).json({ error: 'Purana login khatm ho gaya hai. Dobara login karo. / Session expired, please login again.' });
    }
  } catch { /* database check fail ho to request aage badhne do */ }
  next();
}
const role = (...roles) => (req, res, next) => roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Ye page aapke liye nahi hai. / Not allowed for your role.' });
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, emailVerified: !!u.emailVerified });
const normalizeEmail = (email) => String(email || '').trim().toLowerCase();
const cleanPassword = (pw) => String(pw || '').trim(); // mobile keyboard/autofill ke space se login fail na ho
const tokenFor = (u) => jwt.sign({ id: u.id, email: u.email, role: u.role, name: u.name, tv: u.tokenVersion || 0, jti: crypto.randomBytes(8).toString('hex') }, SECRET(), { expiresIn: '7d' });
// Ownership: record must belong to the logged-in user (admin may read all).
async function owned(req, collection, id) {
  const doc = await db.getById(collection, id);
  if (!doc) throw bad('Ye record nahi mila. Page dobara kholo; purana record ho to naya banao. / This record was not found. Reload the page.', 404);
  const owner = doc.ownerId || doc.userId;
  if (req.user.role !== 'admin' && String(owner) !== String(req.user.id)) throw bad('Ye record dusre kisan ka hai, aap ise nahi dekh sakte. / This record belongs to another farmer.', 403);
  return doc;
}
const loginAttempts = new Map();
function rateLimit(key) {
  const now = Date.now(); const arr = (loginAttempts.get(key) || []).filter(t => now - t < 15 * 60 * 1000);
  arr.push(now); loginAttempts.set(key, arr);
  if (arr.length > 20) throw bad('Bahut baar try ho gaya. 15 minute baad fir try karein. / Too many attempts, try after 15 minutes.', 429);
}

app.get('/api/health', (req, res) => res.json({ ok: true, app: 'AgroSetu AI', apiVersion: 31, version: '2027-01-02.1', database: db.dbMode(), aiMode: ext.aiMode(), weatherProvider: 'Open-Meteo', googleOAuth: googleClientId() ? 'configured' : 'not configured', timeIST: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) }));
app.get('/api/locations', (req, res) => res.json({ states: Object.keys(INDIA_LOCATIONS), locations: INDIA_LOCATIONS, totalDistricts: Object.values(INDIA_LOCATIONS).reduce((n, d) => n + d.length, 0) }));
app.get('/api/config', (req, res) => res.json({ googleClientId: googleClientId() || null, aiMode: ext.aiMode(), database: db.dbMode() }));

// ---------- Auth ----------
app.post('/api/auth/register', wrap(async (req, res) => {
  const { name, email, role: r, state, district, village } = req.body || {}; const password = cleanPassword(req.body?.password); const confirmPassword = req.body?.confirmPassword === undefined ? undefined : cleanPassword(req.body.confirmPassword);
  const locErr = checkStateDistrict(state, district); if (locErr) throw bad(locErr);
  if (!name || !email || !password) throw bad('Name, email and password are required / Naam, email aur password zaruri hai');
  if (String(name).trim().length < 2) throw bad('Enter your full name / Apna pura naam likhein');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) throw bad('Enter a valid email / Sahi email likhein');
  const pwErr = logic.validatePassword(password); if (pwErr) throw bad(pwErr);
  if (confirmPassword !== undefined && confirmPassword !== password) throw bad('Passwords do not match / Dono password ek jaise nahi hain');
  if (await db.findOne('User', { email: normalizeEmail(email) })) throw bad('Ye email pehle se registered hai. Login karo. / Account already exists with this email. Please login.', 409);
  const userRole = ['farmer', 'expert'].includes(r) ? r : 'farmer'; // admin never self-assigned
  const user = await db.insert('User', { name: String(name).trim(), email: normalizeEmail(email), passwordHash: await bcrypt.hash(password, 10), role: userRole, emailVerified: false });
  await db.insert('FarmerProfile', { userId: user.id, fullName: String(name).trim(), language: 'hi', state: state || 'Uttar Pradesh', district: district || 'Bhadohi', village: village || '' });
  await audit(user.id, 'register', 'User', user.id, 'New account registered');
  console.log('✅ AgroSetu AI Register success | POST /api/auth/register | status: 201');
  res.status(201).json({ token: tokenFor(user), user: publicUser(user), profileComplete: false, note: 'Account ban gaya hai. Ab login karke istemal karein. / Account created, you can login now.' });
}));
app.post('/api/auth/login', wrap(async (req, res) => {
  const { email } = req.body || {}; const password = cleanPassword(req.body?.password);
  if (!email || !password) throw bad('Email and password are required / Email aur password zaruri hai');
  rateLimit(String(email || ''));
  const user = await db.findOne('User', { email: normalizeEmail(email) });
  if (!user || !user.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) throw bad('Email ya password galat hai. Fir se check karke likhein. / Invalid email or password.', 401);
  console.log('✅ AgroSetu AI Login success | POST /api/auth/login | status: 200');
  res.json({ token: tokenFor(user), user: publicUser(user) });
}));
app.get('/api/auth/me', auth, wrap(async (req, res) => { const u = await db.getById('User', req.user.id); if (!u) throw bad('Purana login khatm ho gaya hai. Dobara login karo. / User not found, please login again.', 401); res.json({ user: publicUser(u) }); }));
app.post('/api/auth/logout', auth, (req, res) => { if (req.user.jti) revokedTokens.add(req.user.jti); res.json({ ok: true, message: 'Logout ho gaya. / Logged out.' }); });
// Account delete: password + typing DELETE required; cascades all owned data.
app.delete('/api/auth/account', auth, wrap(async (req, res) => {
  const { password, confirm } = req.body || {};
  if (confirm !== 'DELETE') throw bad('Type DELETE to confirm account deletion / Confirm karne ke liye DELETE likhein');
  const user = await db.getById('User', req.user.id); if (!user) throw bad('Purana login khatm ho gaya hai. Dobara login karo. / User not found, please login again.', 401);
  if (user.passwordHash && !(await bcrypt.compare(String(password || ''), user.passwordHash))) throw bad('Password is incorrect / Password galat hai', 401);
  const ownedCollections = ['Farm','Field','CropCycle','SoilReading','WeatherRecord','CropImage','AIDiagnosis','Advisory','FarmActivity','Harvest','SaleTransaction','Expense','MarketplaceListing','ChatMessage','WeightRecord'];
  let deleted = 0;
  for (const c of ownedCollections) for (const row of await db.find(c, { ownerId: user.id })) { await db.remove(c, row.id); deleted++; }
  for (const n of await db.find('Notification', { userId: user.id })) { await db.remove('Notification', n.id); deleted++; }
  const profile = await db.findOne('FarmerProfile', { userId: user.id }); if (profile) await db.remove('FarmerProfile', profile.id);
  await db.remove('User', user.id);
  if (req.user.jti) revokedTokens.add(req.user.jti);
  res.json({ ok: true, message: 'Account and all your records deleted / Account aur saara data delete ho gaya', deletedRecords: deleted });
}));
app.post('/api/auth/forgot-password', wrap(async (req, res) => {
  const { email } = req.body || {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email))) throw bad('Sahi email likhein. / Enter a valid email.');
  rateLimit('forgot:' + normalizeEmail(email));
  const user = await db.findOne('User', { email: normalizeEmail(email) });
  const generic = { ok: true, demo: true, message: 'Agar ye email registered hai, to reset code neeche dikhega. DEMO: asli email nahi jata hai.' };
  if (!user) return res.json(generic);
  const raw = crypto.randomBytes(24).toString('hex');
  await db.update('User', user.id, { resetTokenHash: crypto.createHash('sha256').update(raw).digest('hex'), resetExpires: new Date(Date.now() + 30 * 60 * 1000).toISOString() });
  // No real email is sent (no email provider). Demo preview only outside production.
  if (process.env.NODE_ENV !== 'production') generic.demoResetToken = raw, generic.note = 'DEMO: asli email nahi gaya, code yahi dikh raha hai. Code 30 minute chalega.';
  res.json(generic);
}));
app.post('/api/auth/reset-password', wrap(async (req, res) => {
  const { email, token } = req.body || {}; const password = cleanPassword(req.body?.password);
  const pwErr2 = logic.validatePassword(password); if (pwErr2) throw bad(pwErr2);
  if (req.body.confirmPassword !== undefined && cleanPassword(req.body.confirmPassword) !== password) throw bad('Passwords do not match / Dono password ek jaise nahi hain');
  const user = await db.findOne('User', { email: normalizeEmail(email) });
  const hash = crypto.createHash('sha256').update(String(token || '').trim()).digest('hex');
  if (!user || user.resetTokenHash !== hash || !user.resetExpires || new Date(user.resetExpires) < new Date()) throw bad('Reset code galat hai ya uska time khatm ho gaya hai. Naya code mangein. / Reset code is invalid or expired.', 400);
  await db.update('User', user.id, { passwordHash: await bcrypt.hash(password, 10), resetTokenHash: null, resetExpires: null, tokenVersion: (user.tokenVersion || 0) + 1 });
  await audit(user.id, 'password-reset', 'User', user.id, 'Password reset completed');
  res.json({ ok: true, message: 'Password badal gaya. Ab naye password se login karein. / Password changed. Please login.' });
}));
app.post('/api/auth/google', wrap(async (req, res) => {
  const clientId = googleClientId();
  if (!clientId) throw bad('Google login abhi chalu nahi hai (not configured). Email aur password se login karein. / Google login coming soon.', 501);
  const idToken = (req.body || {}).idToken || (req.body || {}).credential;
  if (!idToken) throw bad('Google login pura nahi hua. Email aur password se login karein.');
  let p;
  try { p = await googleAuth.verifyGoogleIdToken(idToken, clientId); }
  catch { throw bad('Google login confirm nahi hua. Email aur password se login karein.', 401); }
  let user = await db.findOne('User', { email: p.email });
  if (!user) {
    user = await db.insert('User', { name: p.name || p.email, email: p.email, googleId: p.sub, role: 'farmer', emailVerified: true });
    await db.insert('FarmerProfile', { userId: user.id, fullName: user.name, language: 'hi', state: 'Uttar Pradesh', district: 'Bhadohi', village: '' });
    await audit(user.id, 'google-register', 'User', user.id, 'Account created with Google');
  } else if (!user.googleId || !user.emailVerified) {
    user = await db.update('User', user.id, { googleId: p.sub, emailVerified: true });
  }
  console.log('✅ AgroSetu AI Google login success | POST /api/auth/google | status: 200');
  res.json({ token: tokenFor(user), user: publicUser(user) });
}));

const profileComplete = (p) => !!(p && p.mobile && p.village && p.state && p.district);
// ---------- Profile ----------
app.get('/api/profile', auth, wrap(async (req, res) => { const profile = await db.findOne('FarmerProfile', { userId: req.user.id }); res.json({ profile, profileComplete: profileComplete(profile) }); }));
app.put('/api/profile', auth, wrap(async (req, res) => {
  const allowed = ['fullName','mobile','village','district','state','language','farmLocation'];
  const patch = {}; allowed.forEach(k => { if (req.body[k] !== undefined) patch[k] = req.body[k]; });
  if (patch.mobile && !/^[6-9]\d{9}$/.test(String(patch.mobile))) throw bad('Sahi 10 ank ka mobile number likhein. / Enter a valid 10-digit mobile number.');
  const locErr2 = checkStateDistrict(patch.state, patch.district); if (locErr2) throw bad(locErr2);
  let p = await db.findOne('FarmerProfile', { userId: req.user.id });
  p = p ? await db.update('FarmerProfile', p.id, patch) : await db.insert('FarmerProfile', { userId: req.user.id, ...patch });
  res.json({ profile: p, profileComplete: profileComplete(p) });
}));

// ---------- Generic owned CRUD helper ----------
// Cascade rules (documented): Farm→Fields→Crops→(soil,activities,expenses,harvests,sales,advisories,diagnoses,images,chat);
// Field→Crops+soil; Crop→dependents; Harvest→Sales. No orphan records left.
async function deleteWhere(collection, filter) { for (const r of await db.find(collection, filter)) await db.remove(collection, r.id); }
async function cascadeCrop(cropId) {
  for (const h of await db.find('Harvest', { cropId })) await deleteWhere('SaleTransaction', { harvestId: h.id });
  for (const c of ['SoilReading','FarmActivity','Expense','Harvest','SaleTransaction','Advisory','AIDiagnosis','CropImage','ChatMessage']) await deleteWhere(c, { cropId });
}
async function cascadeField(fieldId) {
  for (const crop of await db.find('CropCycle', { fieldId })) { await cascadeCrop(crop.id); await db.remove('CropCycle', crop.id); }
  await deleteWhere('SoilReading', { fieldId });
}
async function cascadeFarm(farmId) {
  for (const f of await db.find('Field', { farmId })) { await cascadeField(f.id); await db.remove('Field', f.id); }
  await deleteWhere('WeatherRecord', { farmId });
}
function crud(path, collection, { required = [], validate, beforeCreate, decorate, onDelete, stripFields = [] } = {}) {
  app.get(path, auth, wrap(async (req, res) => {
    let rows = req.user.role === 'admin' ? await db.find(collection) : await db.find(collection, { ownerId: req.user.id });
    if (decorate) rows = await Promise.all(rows.map(r => decorate(req, r)));
    res.json({ items: rows });
  }));
  app.post(path, auth, wrap(async (req, res) => {
    const fieldLabel = { name: 'Naam / Name', farmId: 'Khet / Farm', fieldId: 'Plot / Field', cropName: 'Fasal ka naam / Crop name', cropId: 'Fasal / Crop', type: 'Prakar / Type', category: 'Prakar / Category', amount: 'Rakam / Amount', quantity: 'Matra / Quantity' };
    for (const f of required) if (req.body[f] === undefined || req.body[f] === '') throw bad(`${fieldLabel[f] || 'Ye jankari'} zaruri hai, pehle ye bharein. / This field is required.`);
    if (validate) { const e = validate(req.body); if (e) throw bad(e); }
    let data = { ...req.body, ownerId: req.user.id }; delete data.id;
    if (beforeCreate) data = await beforeCreate(req, data);
    const doc = await db.insert(collection, data);
    await audit(req.user.id, 'create', collection, doc.id, `${collection} created`);
    res.status(201).json({ item: decorate ? await decorate(req, doc) : doc });
  }));
  app.put(`${path}/:id`, auth, wrap(async (req, res) => {
    await owned(req, collection, req.params.id);
    const patch = { ...req.body }; delete patch.id; delete patch.ownerId; stripFields.forEach(f => delete patch[f]);
    if (validate) { const e = validate({ ...(await db.getById(collection, req.params.id)), ...patch }); if (e) throw bad(e); }
    const doc = await db.update(collection, req.params.id, patch);
    await audit(req.user.id, 'update', collection, doc.id, `${collection} updated`);
    res.json({ item: decorate ? await decorate(req, doc) : doc });
  }));
  app.delete(`${path}/:id`, auth, wrap(async (req, res) => {
    await owned(req, collection, req.params.id);
    if (onDelete) await onDelete(req.params.id);
    await db.remove(collection, req.params.id);
    await audit(req.user.id, 'delete', collection, req.params.id, `${collection} deleted`);
    res.json({ ok: true });
  }));
}
const numCheck = (fields) => (b) => { for (const f of fields) if (b[f] !== undefined && b[f] !== '' && (!Number.isFinite(Number(b[f])) || Number(b[f]) < 0)) return 'Matra ya rakam me sahi number likhein, minus wala number nahi chalega. / Enter a valid number.'; return null; };


const checkLatLon = (b) => {
  if (b.latitude !== undefined && b.latitude !== null && b.latitude !== '' && (!Number.isFinite(Number(b.latitude)) || Number(b.latitude) < -90 || Number(b.latitude) > 90)) return 'Khet ki location sahi nahi hai. Meri location lo button se fir lein. / Farm latitude is not valid.';
  if (b.longitude !== undefined && b.longitude !== null && b.longitude !== '' && (!Number.isFinite(Number(b.longitude)) || Number(b.longitude) < -180 || Number(b.longitude) > 180)) return 'Khet ki location sahi nahi hai. Meri location lo button se fir lein. / Farm longitude is not valid.';
  return null;
};
const checkCropDates = (b) => {
  const validDate = (v) => { if (!v) return true; const m = String(v).slice(0,10).match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) return false; const d = new Date(Date.UTC(+m[1], +m[2]-1, +m[3])); return d.getUTCFullYear()===+m[1] && d.getUTCMonth()===+m[2]-1 && d.getUTCDate()===+m[3]; };
  if (!validDate(b.sowingDate) || !validDate(b.expectedHarvestDate)) return 'Date sahi likhein, jaise 2026-11-15. / Enter a valid date.';
  if (b.sowingDate && b.expectedHarvestDate && String(b.expectedHarvestDate).slice(0,10) < String(b.sowingDate).slice(0,10)) return 'Katai ki date buwai ki date ke baad honi chahiye. / Harvest date must be after sowing date.';
  if (b.stage && !logic.CROP_STAGES.includes(b.stage)) return 'Fasal ki stage sahi chunein. / Choose a valid crop stage.';
  return null;
};

crud('/api/farms', 'Farm', { required: ['name'], validate: (b) => numCheck(['area'])(b) || checkLatLon(b) || checkStateDistrict(b.state, b.district), onDelete: cascadeFarm });
crud('/api/fields', 'Field', { required: ['farmId', 'name'], validate: numCheck(['area']), beforeCreate: async (req, d) => { await owned(req, 'Farm', d.farmId); return d; }, onDelete: cascadeField });
crud('/api/crops', 'CropCycle', { required: ['fieldId', 'cropName'], validate: checkCropDates, beforeCreate: async (req, d) => { const f = await owned(req, 'Field', d.fieldId); d.farmId = f.farmId; d.status = d.status || 'active'; d.stage = d.stage || 'sowing'; return d; }, onDelete: cascadeCrop });
crud('/api/soil', 'SoilReading', { required: ['fieldId'], validate: (b) => logic.validateSoil(b)[0] || null,
  beforeCreate: async (req, d) => { await owned(req, 'Field', d.fieldId); if (d.cropId) await owned(req, 'CropCycle', d.cropId); d.source = d.source || 'Manual entry'; d.recordedAt = d.recordedAt || new Date().toISOString(); ['ph','moisture','nitrogen','phosphorus','potassium','temperature'].forEach(k => { if (d[k] !== undefined && d[k] !== '') d[k] = Number(d[k]); }); return d; } });
crud('/api/activities', 'FarmActivity', { required: ['cropId', 'type'], validate: numCheck(['cost','quantity']), beforeCreate: async (req, d) => { const c = await owned(req, 'CropCycle', d.cropId); d.fieldId = c.fieldId; d.date = d.date || new Date().toISOString().slice(0,10); if (d.cost) d.cost = Number(d.cost); return d; } });
crud('/api/expenses', 'Expense', { required: ['cropId', 'category', 'amount'], validate: numCheck(['amount']), beforeCreate: async (req, d) => { await owned(req, 'CropCycle', d.cropId); d.amount = Number(d.amount); d.date = d.date || new Date().toISOString().slice(0,10); return d; } });
async function decorateHarvest(req, h) {
  const sales = await db.find('SaleTransaction', { harvestId: h.id });
  return { ...h, soldQuantity: logic.round2(sales.reduce((s,x)=>s+Number(x.quantity||0),0)), remainingQuantity: logic.remainingQty(h.quantity, sales) };
}
crud('/api/harvests', 'Harvest', { required: ['cropId', 'quantity'], validate: numCheck(['quantity']), decorate: decorateHarvest, onDelete: async (id) => deleteWhere('SaleTransaction', { harvestId: id }),
  beforeCreate: async (req, d) => { const c = await owned(req, 'CropCycle', d.cropId); d.fieldId = c.fieldId; d.cropName = d.cropName || c.cropName; d.unit = d.unit || 'quintal'; d.quantity = Number(d.quantity); d.date = d.date || new Date().toISOString().slice(0,10); return d; } });

// Sales — oversell prevention + gross calculation in code.
app.get('/api/sales', auth, wrap(async (req, res) => res.json({ items: await db.find('SaleTransaction', req.user.role === 'admin' ? {} : { ownerId: req.user.id }) })));
app.post('/api/sales', auth, wrap(async (req, res) => {
  const { harvestId, buyer, quantity, rate } = req.body || {};
  if (!harvestId || !buyer || !quantity || !rate) throw bad('Katai, kharidne wala, matra aur rate, sab bharein. / Harvest, buyer, quantity and rate are required.');
  const harvest = await owned(req, 'Harvest', harvestId);
  const existing = await db.find('SaleTransaction', { harvestId });
  const remaining = logic.remainingQty(harvest.quantity, existing);
  if (Number(quantity) <= 0 || Number(rate) <= 0) throw bad('Matra aur rate zero se zyada likhein. / Quantity and rate must be more than zero.');
  if (Number(quantity) > remaining) throw bad(`Itna nahi bech sakte. Is katai me sirf ${remaining} ${harvest.unit} bacha hai. / Only ${remaining} ${harvest.unit} remaining.`);
  const sale = await db.insert('SaleTransaction', { ownerId: req.user.id, harvestId, cropId: harvest.cropId, buyer, date: req.body.date || new Date().toISOString().slice(0,10), quantity: Number(quantity), unit: harvest.unit, rate: Number(rate), gross: logic.grossValue(quantity, rate), deductions: Number(req.body.deductions || 0), transportCost: Number(req.body.transportCost || 0) });
  await audit(req.user.id, 'create', 'SaleTransaction', sale.id, `Sale ${quantity} ${harvest.unit} @ ₹${rate}`);
  res.status(201).json({ item: sale, remainingQuantity: logic.round2(remaining - Number(quantity)) });
}));
app.delete('/api/sales/:id', auth, wrap(async (req, res) => { await owned(req, 'SaleTransaction', req.params.id); await db.remove('SaleTransaction', req.params.id); res.json({ ok: true }); }));

// ---------- Wazan Hisaab + Fasal Calendar ----------
// Hisaab hamesha server par hota hai, phone se aaya total nahi maante.
crud('/api/wazan', 'WeightRecord', {
  required: ['weights'], stripFields: ['weights','bagCount','totalKg','totalQuintal','quintalPart','kgPart','ratePerQuintal','totalMoney'],
  validate: (b) => logic.wazanHisaab(b.weights, b.ratePerQuintal).error || null,
  beforeCreate: async (req, d) => {
    const calc = logic.wazanHisaab(d.weights, d.ratePerQuintal);
    if (d.cropId) { const c = await owned(req, 'CropCycle', d.cropId); d.cropName = d.cropName || c.cropName; }
    return { ownerId: req.user.id, cropId: d.cropId || null, cropName: String(d.cropName || 'Fasal').slice(0, 80),
      buyer: String(d.buyer || '').slice(0, 80), date: d.date || new Date().toISOString().slice(0, 10),
      notes: String(d.notes || '').slice(0, 300), ...calc };
  },
});
app.post('/api/wazan/calculate', auth, wrap(async (req, res) => {
  const calc = logic.wazanHisaab((req.body || {}).weights, (req.body || {}).ratePerQuintal);
  if (calc.error) throw bad(calc.error);
  res.json({ result: calc });
}));
app.get('/api/crop-calendar', auth, wrap(async (req, res) => {
  const crops = await db.find('CropCycle', req.user.role === 'admin' ? {} : { ownerId: req.user.id });
  const items = crops.map(c => logic.cropCalendar(c))
    .sort((a, b) => (a.daysToHarvest === null ? 9999 : a.daysToHarvest) - (b.daysToHarvest === null ? 9999 : b.daysToHarvest));
  res.json({ items });
}));

// ---------- Weather ----------
app.get('/api/weather', auth, wrap(async (req, res) => {
  let { lat, lon, farmId } = req.query;
  if (farmId) { const f = await owned(req, 'Farm', farmId); lat = f.latitude; lon = f.longitude; }
  if (lat === undefined || lon === undefined || lat === '' || lon === '') throw bad('Khet ki location nahi mili. Khet page par Meri location lo dabayein, fir asli mausam dikhega. / Add your farm location to see real weather.');
  if (!Number.isFinite(Number(lat)) || Number(lat) < -90 || Number(lat) > 90 || !Number.isFinite(Number(lon)) || Number(lon) < -180 || Number(lon) > 180) throw bad('Khet ki location sahi nahi hai. Meri location lo button se fir lein. / Farm location is not valid.');
  try {
    const w = await ext.fetchWeather(Number(lat), Number(lon));
    const rec = await db.insert('WeatherRecord', { ownerId: req.user.id, farmId: farmId || null, latitude: Number(lat), longitude: Number(lon), ...w });
    if (w.rainfall > 10) await notify(req.user.id, 'weather', 'Baarish ki suchna / Rain alert', `Aapke khet par baarish ${w.rainfall} mm ka andaz hai. Spray abhi rok dein. / Rain expected, delay spraying.`, 'rain-' + new Date().toISOString().slice(0,10));
    res.json({ weather: rec });
  } catch (e) {
    res.status(502).json({ error: 'Mausam abhi nahi mil raha. Thodi der baad fir try karein. Manmani mausam nahi dikhayenge. / Weather unavailable, try again later.', detail: e.message });
  }
}));

// ---------- Aaj Spray Karein ya Nahi? ----------
app.get('/api/spray-advice', auth, wrap(async (req, res) => {
  let farm = null;
  if (req.query.farmId) farm = await owned(req, 'Farm', req.query.farmId);
  else farm = (await db.find('Farm', { ownerId: req.user.id })).find(f => f.latitude != null && f.longitude != null) || null;
  if (farm && farm.latitude != null && farm.longitude != null) {
    try {
      const w = await ext.fetchWeather(Number(farm.latitude), Number(farm.longitude));
      return res.json({ advice: logic.sprayAdvice(w), farmName: farm.name, live: true });
    } catch (e) {
      // Asli mausam na mile to manmani/demo tapman apne aap nahi dikhayenge.
      return res.json({ advice: null, farmName: farm.name, live: false, weatherUnavailable: true, message: 'Asli mausam abhi nahi mil raha. Thodi der baad fir dekhein, manmani tapman nahi dikhayenge. Neeche demo button se example dekh sakte hain.' });
    }
  }
  // Location na ho to saaf bolo; demo sirf alag button dabane par.
  res.json({ advice: null, farmName: farm ? farm.name : null, live: false, needsLocation: true, message: 'Khet ki location dalo, tabhi asli tapman aur mausam dikhega. Manmani tapman nahi dikhayenge.' });
}));
app.post('/api/spray-advice/check', auth, wrap(async (req, res) => {
  const b = req.body || {};
  if (b.scenario && logic.DEMO_SPRAY_SCENARIOS[b.scenario]) {
    return res.json({ advice: logic.sprayAdvice(logic.DEMO_SPRAY_SCENARIOS[b.scenario]), live: false, scenario: b.scenario });
  }
  if (['temperature','humidity','windSpeed','rainfall','forecastRain'].every(k => b[k] === undefined || b[k] === null || b[k] === '')) throw bad('Pehle mausam ki jankari dein ya demo button dabayein. Bina mausam spray ki salah nahi denge. / Give weather details or tap a demo button first.');
  const w = { temperature: b.temperature, apparentTemperature: b.apparentTemperature, minTemp: b.minTemp, maxTemp: b.maxTemp, rainChance: b.rainChance, humidity: b.humidity, windSpeed: b.windSpeed, rainfall: b.rainfall, forecastRain: b.forecastRain, isDemo: true, source: 'DEMO — aapke diye mausam par salah (demo)' };
  res.json({ advice: logic.sprayAdvice(w, { hourIST: b.hourIST }), live: false });
}));


// ---------- Aaj Paani Dein ya Nahi? Sinchai salah ----------
app.get('/api/irrigation-advice', auth, wrap(async (req, res) => {
  let farm = null;
  if (req.query.farmId) farm = await owned(req, 'Farm', req.query.farmId);
  else farm = (await db.find('Farm', { ownerId: req.user.id })).find(f => f.latitude != null && f.longitude != null) || null;
  let soilMoisture = null;
  const soils = (await db.find('SoilReading', { ownerId: req.user.id })).filter(x => x.moisture !== undefined && x.moisture !== null && x.moisture !== '');
  if (soils.length) soilMoisture = Number(soils[soils.length - 1].moisture);
  if (farm && farm.latitude != null && farm.longitude != null) {
    try {
      const w = await ext.fetchWeather(Number(farm.latitude), Number(farm.longitude));
      return res.json({ advice: logic.irrigationAdvice(w, soilMoisture), farmName: farm.name, live: true, soilMoisture });
    } catch (e) {
      return res.json({ advice: null, farmName: farm.name, live: false, weatherUnavailable: true, soilMoisture, message: 'Asli mausam abhi nahi mil raha. Thodi der baad fir dekhein, manmani salah nahi denge. Neeche demo button se example dekh sakte hain.' });
    }
  }
  res.json({ advice: null, farmName: farm ? farm.name : null, live: false, needsLocation: true, soilMoisture, message: 'Khet ki location dalo, tabhi asli mausam dekh kar paani ki salah milegi. Manmani salah nahi denge.' });
}));
app.post('/api/irrigation-advice/check', auth, wrap(async (req, res) => {
  const b = req.body || {};
  if (b.scenario && logic.DEMO_IRRIGATION_SCENARIOS[b.scenario]) {
    const sc = logic.DEMO_IRRIGATION_SCENARIOS[b.scenario];
    return res.json({ advice: logic.irrigationAdvice(sc.weather, sc.soilMoisture), live: false, scenario: b.scenario });
  }
  if ((b.soilMoisture === undefined || b.soilMoisture === '') && ['temperature','rainfall','forecastRain','rainChance'].every(k => b[k] === undefined || b[k] === null || b[k] === '')) throw bad('Pehle mitti ki nami ya mausam ki jankari dein, ya demo button dabayein. / Give soil moisture or weather details, or tap a demo button.');
  if (b.soilMoisture !== undefined && b.soilMoisture !== '' && (!Number.isFinite(Number(b.soilMoisture)) || Number(b.soilMoisture) < 0 || Number(b.soilMoisture) > 100)) throw bad('Mitti ki nami 0 se 100 ke beech likhein. / Soil moisture must be between 0 and 100.');
  const w = { temperature: b.temperature, humidity: b.humidity, windSpeed: b.windSpeed, rainfall: b.rainfall, forecastRain: b.forecastRain, rainChance: b.rainChance, isDemo: true, source: 'DEMO — aapke diye mausam par salah (demo)' };
  res.json({ advice: logic.irrigationAdvice(w, b.soilMoisture, { hourIST: b.hourIST }), live: false });
}));


app.post('/api/seed-calc', auth, wrap(async (req, res) => {
  const b = req.body || {};
  const result = logic.seedCalc(b.crop, b.area, b.unit);
  if (!result) throw bad('Fasal chunein aur khet ka size sahi likhein (0 se bada). / Choose a crop and enter a valid area.');
  res.json({ result, live: false });
}));

app.post('/api/plant-calc', auth, wrap(async (req, res) => {
  const b = req.body || {};
  const result = logic.plantCalc(b.area, b.unit, b.rowSpacingCm, b.plantSpacingCm);
  if (!result) throw bad('Khet ka size sahi likhein aur doori 5 se 1000 cm ke beech likhein. / Enter a valid area and spacing between 5 and 1000 cm.');
  res.json({ result, live: false });
}));

app.post('/api/land-calc', auth, wrap(async (req, res) => {
  const b = req.body || {};
  const result = logic.landCalc(b.length, b.width, b.unit);
  if (!result) throw bad('Khet ki lambai aur chaudi sahi likhein (0 se badi). / Enter valid length and width.');
  res.json({ result, live: false });
}));

app.post('/api/yield-calc', auth, wrap(async (req, res) => {
  const b = req.body || {};
  const result = logic.yieldCalc(b.area, b.unit, b.quintalPerAcre, b.ratePerQuintal);
  if (!result) throw bad('Khet ka size aur per acre upaj andaz sahi likhein (0 se bada). / Enter a valid area and expected yield per acre.');
  res.json({ result, live: false });
}));

app.post('/api/khad-calc', auth, wrap(async (req, res) => {
  const b = req.body || {};
  const result = logic.khadCalc(b.area, b.unit, b.kgPerAcre, b.bagKg, b.pricePerBag);
  if (!result) throw bad('Khet ka size, per acre khad aur bori ka wazan sahi likhein (0 se bada). / Enter a valid area, fertiliser per acre and bag weight.');
  res.json({ result, live: false });
}));

app.post('/api/majdoor-calc', auth, wrap(async (req, res) => {
  const b = req.body || {};
  const result = logic.majdoorCalc(b.workers, b.days, b.dailyWage, b.extraCost);
  if (!result) throw bad('Mazdoor ki sankhya, din aur roz ki mazdoori sahi likhein (0 se bada). / Enter valid workers, days and daily wage.');
  res.json({ result, live: false });
}));

app.post('/api/bhandaran-calc', auth, wrap(async (req, res) => {
  const b = req.body || {};
  const result = logic.bhandaranCalc(b.quintal, b.months, b.ratePerQuintalMonth, b.extraCost);
  if (!result) throw bad('Quintal, mahine aur per quintal mahina kiraya sahi likhein (0 se bada). / Enter valid quintals, months and rent per quintal per month.');
  res.json({ result, live: false });
}));

app.post('/api/dhulai-calc', auth, wrap(async (req, res) => {
  const b = req.body || {};
  const result = logic.dhulaiCalc(b.quintal, b.trips, b.ratePerTrip, b.extraCost);
  if (!result) throw bad('Quintal, chakkar aur per chakkar kiraya sahi likhein (0 se bada). / Enter valid quintals, trips and rate per trip.');
  res.json({ result, live: false });
}));

// Mera data: user apna saara data ek file me save kar sake. Password kabhi nahi.
app.get('/api/my-data', auth, wrap(async (req, res) => {
  const user = await db.getById('User', req.user.id);
  const profile = await db.findOne('FarmerProfile', { userId: req.user.id });
  const collections = ['Farm','Field','CropCycle','SoilReading','WeatherRecord','CropImage','AIDiagnosis','Advisory','FarmActivity','Harvest','SaleTransaction','Expense','MarketplaceListing','ChatMessage','WeightRecord'];
  const data = {};
  for (const c of collections) data[c] = await db.find(c, { ownerId: req.user.id });
  data.Notification = await db.find('Notification', { userId: req.user.id });
  const counts = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.length]));
  res.json({ app: 'AgroSetu AI', version: '2027-01-02.1', exportedAtIST: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }), user: user ? publicUser(user) : null, profile: profile || null, counts, data, note: 'Ye aapka apna data hai. Password is file me nahi hai. / Your own data export. Password is not included.' });
}));

// ---------- AI: image analysis + chat + recommendations ----------
app.post('/api/ai/analyze-image', auth, wrap(async (req, res) => {
  const { cropId, observation, imageDataUrl, fileName } = req.body || {};
  let crop = null; if (cropId) crop = await owned(req, 'CropCycle', cropId);
  if (imageDataUrl && imageDataUrl.length > 5_500_000) throw bad('Photo bahut badi hai. Chhoti photo chunein. / Photo is too large.');
  const soil = cropId ? ((await db.find('SoilReading', { cropId }))[0] || (await db.find('SoilReading', { fieldId: crop.fieldId }))[0] || null) : null;
  const nutrient = logic.nutrientDeficiency(soil);
  // Store thumbnail (data URL) for history; capped by size check above.
  const image = await db.insert('CropImage', { ownerId: req.user.id, cropId: cropId || null, fieldId: crop?.fieldId || null, fileName: fileName || 'crop-photo', imageDataUrl: imageDataUrl || null, observation: observation || '', source: req.body.source === 'camera' ? 'camera' : 'upload' });
  let result;
  if (ext.aiMode() === 'gemini') {
    try { result = await ext.geminiImageAnalysis({ crop, observation, imageDataUrl }); }
    catch (e) { result = { ...logic.demoDiagnosis({ crop, observation }), limitations: 'Gemini call failed. Demo jaanch dikha rahe hain, bimari pakki nahi hai. Expert se confirm karein.' }; }
  } else result = logic.demoDiagnosis({ crop, observation });
  result = { ...result, nutrientDeficiency: nutrient, soilUsed: soil ? { ph: soil.ph, moisture: soil.moisture, nitrogen: soil.nitrogen, phosphorus: soil.phosphorus, potassium: soil.potassium } : null,
    sections: { diseasePossibility: result.possibleIssues, symptoms: result.observations, nutrientKami: nutrient.filter(n => n.level === 'low' || n.level === 'high').map(n => n.message), khadGuidance: 'Khad (urea/DAP/MOP) ki exact matra yaha nahi di gayi hai. Soil health card aur local agriculture expert se confirm karke hi khad dein. / No exact fertilizer dosage — confirm with soil health card and local expert.' } };
  const diagnosis = await db.insert('AIDiagnosis', { ownerId: req.user.id, cropId: cropId || null, imageId: image.id, mode: result.mode, result, thumbnail: imageDataUrl || null });
  res.status(201).json({ diagnosis });
}));
app.get('/api/ai/diagnoses', auth, wrap(async (req, res) => {
  const rows = (req.user.role === 'expert' || req.user.role === 'admin') ? await db.find('AIDiagnosis') : await db.find('AIDiagnosis', { ownerId: req.user.id });
  res.json({ items: rows });
}));
app.delete('/api/ai/diagnoses/:id', auth, wrap(async (req, res) => {
  const d = await db.getById('AIDiagnosis', req.params.id); if (!d) throw bad('Ye photo jaanch nahi mili. Page dobara kholo. / This analysis was not found.', 404);
  if (req.user.role !== 'admin' && String(d.ownerId) !== String(req.user.id)) throw bad('Ye jaanch dusre kisan ki hai, aap ise nahi dekh sakte. / This analysis belongs to another farmer.', 403);
  if (d.imageId) await db.remove('CropImage', d.imageId);
  await db.remove('AIDiagnosis', d.id); res.json({ ok: true });
}));
app.post('/api/ai/chat', auth, wrap(async (req, res) => {
  const { cropId } = req.body || {}; const message = String((req.body || {}).message || '').trim(); if (!message) throw bad('Pehle apna sawal likhein. / Please write your question.');
  let crop = null, soil = null;
  if (cropId) { crop = await owned(req, 'CropCycle', cropId); soil = (await db.find('SoilReading', { cropId }))[0] || null; }
  let reply;
  if (ext.aiMode() === 'gemini') {
    try {
      const text = await ext.geminiText(`You are AgroSetu AI farming assistant. Answer in simple Hindi/English mix. Crop context: ${JSON.stringify(crop || {})}. Soil: ${JSON.stringify(soil || {})}. Never guarantee diagnosis/yield, never give chemical dosage, advise local expert for high-risk cases. Farmer question: ${message}`);
      reply = { mode: 'gemini', isDemo: false, answer: text, limitations: 'AI advisory only; confirm high-risk decisions with local expert.' };
    } catch (e) { reply = { ...logic.demoChat(message, { crop, soil }), limitations: 'Gemini call failed. Demo jawab dikha rahe hain, expert se confirm karein.' }; }
  } else reply = logic.demoChat(message, { crop, soil });
  const userMsg = await db.insert('ChatMessage', { ownerId: req.user.id, cropId: cropId || null, from: 'you', text: String(message), mode: 'user' });
  const aiMsg = await db.insert('ChatMessage', { ownerId: req.user.id, cropId: cropId || null, from: 'ai', text: reply.answer, mode: reply.mode });
  res.json({ ...reply, messageIds: { user: userMsg.id, ai: aiMsg.id } });
}));
app.get('/api/ai/chat/history', auth, wrap(async (req, res) => res.json({ items: (await db.find('ChatMessage', { ownerId: req.user.id })).reverse() })));
app.delete('/api/ai/chat/messages/:id', auth, wrap(async (req, res) => { await owned(req, 'ChatMessage', req.params.id); await db.remove('ChatMessage', req.params.id); res.json({ ok: true }); }));
app.delete('/api/ai/chat/history', auth, wrap(async (req, res) => { const rows = await db.find('ChatMessage', { ownerId: req.user.id }); for (const r of rows) await db.remove('ChatMessage', r.id); res.json({ ok: true, deleted: rows.length }); }));
app.post('/api/recommendations/generate', auth, wrap(async (req, res) => {
  const { cropId } = req.body || {}; if (!cropId) throw bad('Pehle fasal chunein. / Please select a crop first.');
  const crop = await owned(req, 'CropCycle', cropId);
  const soil = (await db.find('SoilReading', { cropId }))[0] || (await db.find('SoilReading', { fieldId: crop.fieldId }))[0] || null;
  const weather = (await db.find('WeatherRecord', { ownerId: req.user.id }))[0] || null;
  const recs = logic.generateRecommendations({ crop, soil, weather });
  const saved = [];
  for (const r of recs) saved.push(await db.insert('Advisory', { ownerId: req.user.id, cropId, ...r, basedOn: { soilId: soil?.id || null, weatherId: weather?.id || null, stage: crop.stage } }));
  await notify(req.user.id, 'advisory', 'Nayi salah / New recommendations', `${crop.cropName} ke liye ${saved.length} salah bani hai.`, 'adv-' + cropId + '-' + Date.now());
  res.status(201).json({ items: saved });
}));
app.get('/api/recommendations', auth, wrap(async (req, res) => res.json({ items: await db.find('Advisory', req.user.role === 'admin' ? {} : { ownerId: req.user.id }) })));
app.delete('/api/recommendations/:id', auth, wrap(async (req, res) => { await owned(req, 'Advisory', req.params.id); await db.remove('Advisory', req.params.id); res.json({ ok: true }); }));
app.patch('/api/recommendations/:id', auth, wrap(async (req, res) => {
  await owned(req, 'Advisory', req.params.id);
  if (!['pending','accepted','dismissed','completed'].includes(req.body.status)) throw bad('Sahi button chunein: Manzoor, Ho gaya ya Chhod dein. / Choose a valid status.');
  res.json({ item: await db.update('Advisory', req.params.id, { status: req.body.status }) });
}));

// ---------- Finance / history / dashboard ----------
async function financeData(req) {
  const mine = req.user.role === 'admin' ? {} : { ownerId: req.user.id };
  const [harvests, sales, expenses, activities] = await Promise.all([db.find('Harvest', mine), db.find('SaleTransaction', mine), db.find('Expense', mine), db.find('FarmActivity', mine)]);
  const gross = logic.round2(sales.reduce((s,x)=>s+Number(x.gross||0),0));
  const deductions = logic.round2(sales.reduce((s,x)=>s+Number(x.deductions||0),0));
  const transport = logic.round2(sales.reduce((s,x)=>s+Number(x.transportCost||0),0));
  const expenseTotal = logic.round2(expenses.reduce((s,x)=>s+Number(x.amount||0),0) + activities.reduce((s,x)=>s+Number(x.cost||0),0));
  const totalHarvest = logic.round2(harvests.reduce((s,x)=>s+Number(x.quantity||0),0));
  const totalSold = logic.round2(sales.reduce((s,x)=>s+Number(x.quantity||0),0));
  return { summary: { totalHarvestQuantity: totalHarvest, totalSoldQuantity: totalSold, remainingQuantity: logic.round2(totalHarvest-totalSold), grossRevenue: gross, totalExpenses: expenseTotal, transportExpenses: transport, deductions, estimatedNetReturn: logic.netReturn(gross, expenseTotal + transport, deductions), note: 'Estimated net return = gross − recorded expenses − transport − deductions. If some costs are not recorded, this is only an estimate.' }, harvests, sales, expenses, activities };
}
app.get('/api/finance/summary', auth, wrap(async (req, res) => res.json(await financeData(req))));
// Report: same calculations as finance dashboard (single source financeData).
app.get('/api/reports/finance', auth, wrap(async (req, res) => {
  const data = await financeData(req);
  if (req.query.format === 'pdf') { res.setHeader('Content-Type', 'application/pdf'); res.setHeader('Content-Disposition', 'attachment; filename="agrosetu-finance-report.pdf"'); return res.send(financeReportPdf({ ...data, farmer: req.user.name })); }
  const crops = await db.find('CropCycle', req.user.role === 'admin' ? {} : { ownerId: req.user.id });
  res.json({ report: { generatedAt: new Date().toISOString(), farmer: req.user.name, ...data, crops: crops.map(c => ({ id: c.id, cropName: c.cropName, stage: c.stage, season: c.season, status: c.status })) } });
}));
app.get('/api/reports/crop/:cropId', auth, wrap(async (req, res) => {
  const crop = await owned(req, 'CropCycle', req.params.cropId);
  const [soil, activities, expenses, harvests, diagnoses] = await Promise.all([db.find('SoilReading',{cropId:crop.id}), db.find('FarmActivity',{cropId:crop.id}), db.find('Expense',{cropId:crop.id}), db.find('Harvest',{cropId:crop.id}), db.find('AIDiagnosis',{cropId:crop.id})]);
  const sales = []; for (const h of harvests) sales.push(...await db.find('SaleTransaction', { harvestId: h.id }));
  const gross = logic.round2(sales.reduce((s,x)=>s+Number(x.gross||0),0));
  const costs = logic.round2(expenses.reduce((s,x)=>s+Number(x.amount||0),0) + activities.reduce((s,x)=>s+Number(x.cost||0),0) + sales.reduce((s,x)=>s+Number(x.transportCost||0)+Number(x.deductions||0),0));
  const summary = { totalHarvestQuantity: logic.round2(harvests.reduce((s,x)=>s+Number(x.quantity||0),0)), totalSoldQuantity: logic.round2(sales.reduce((s,x)=>s+Number(x.quantity||0),0)), grossRevenue: gross, totalExpenses: costs, estimatedNetReturn: logic.round2(gross - costs) };
  summary.remainingQuantity = logic.round2(summary.totalHarvestQuantity - summary.totalSoldQuantity);
  res.json({ report: { generatedAt: new Date().toISOString(), crop, summary, soil, activities, expenses, harvests, sales, diagnoses: diagnoses.map(d => ({ id: d.id, mode: d.mode, createdAt: d.createdAt })), nutrientDeficiency: logic.nutrientDeficiency(soil[0] || null) } });
}));
app.get('/api/dashboard', auth, wrap(async (req, res) => {
  const mine = req.user.role === 'admin' ? {} : { ownerId: req.user.id };
  const [farms, fields, crops, advisories, notifications, wazanRecords] = await Promise.all([db.find('Farm', mine), db.find('Field', mine), db.find('CropCycle', mine), db.find('Advisory', mine), db.find('Notification', { userId: req.user.id }), db.find('WeightRecord', mine)]);
  const fin = await financeData(req);
  const harvests = await Promise.all(fin.harvests.map(h => decorateHarvest(req, h)));
  const recentActivity = [
    ...fin.activities.map(a => ({ date: a.date || a.createdAt, type: 'activity', text: `${a.type} — ₹${a.cost || 0}` })),
    ...fin.sales.map(s2 => ({ date: s2.date || s2.createdAt, type: 'sale', text: `Sale ${s2.quantity} ${s2.unit} = ₹${s2.gross}` })),
    ...notifications.map(n => ({ date: n.createdAt, type: 'notification', text: n.title })),
  ].sort((a,b) => String(b.date).localeCompare(String(a.date))).slice(0, 8);
  res.json({ counts: { farms: farms.length, fields: fields.length, crops: crops.length, pendingAdvisories: advisories.filter(a=>a.status==='pending').length, unreadNotifications: notifications.filter(n=>!n.read).length }, farms, crops: crops.slice(0,5), notifications: notifications.slice(0,5),
    finance: fin.summary, chart: [ { label: 'Gross revenue', value: fin.summary.grossRevenue }, { label: 'Expenses+transport', value: logic.round2(fin.summary.totalExpenses + fin.summary.transportExpenses) }, { label: 'Deductions', value: fin.summary.deductions }, { label: 'Net return', value: fin.summary.estimatedNetReturn } ],
    remainingHarvest: harvests.map(h => ({ id: h.id, cropName: h.cropName, remainingQuantity: h.remainingQuantity, quantity: h.quantity, unit: h.unit, lowStock: h.quantity > 0 && h.remainingQuantity / h.quantity <= 0.25 })),
    recentActivity,
    cropCalendar: crops.filter(c => c.status === 'active').map(c => logic.cropCalendar(c)).slice(0, 3),
    wazanSummary: { records: wazanRecords.length, totalKg: logic.round2(wazanRecords.reduce((sum, r) => sum + Number(r.totalKg || 0), 0)), totalMoney: logic.round2(wazanRecords.reduce((sum, r) => sum + Number(r.totalMoney || 0), 0)), latest: wazanRecords[0] ? { cropName: wazanRecords[0].cropName, totalKg: wazanRecords[0].totalKg, totalMoney: wazanRecords[0].totalMoney, date: wazanRecords[0].date } : null },
    todaySummary: { activeCrops: crops.filter(c => c.status === 'active').length, pendingAdvice: advisories.filter(a => a.status === 'pending').length, unreadNotifications: notifications.filter(n => !n.read).length, harvestSoon: crops.map(c => logic.cropCalendar(c)).filter(c => c.daysToHarvest !== null && c.daysToHarvest >= 0 && c.daysToHarvest <= 14).length } });
}));
app.get('/api/history/:cropId', auth, wrap(async (req, res) => {
  const crop = await owned(req, 'CropCycle', req.params.cropId);
  const [soil, activities, diagnoses, advisories, harvests] = await Promise.all([db.find('SoilReading',{cropId:crop.id}), db.find('FarmActivity',{cropId:crop.id}), db.find('AIDiagnosis',{cropId:crop.id}), db.find('Advisory',{cropId:crop.id}), db.find('Harvest',{cropId:crop.id})]);
  const sales = []; for (const h of harvests) sales.push(...await db.find('SaleTransaction', { harvestId: h.id }));
  const timeline = [
    ...soil.map(x=>({ date: x.recordedAt || x.createdAt, type:'soil', text:`Soil reading pH ${x.ph ?? '-'} moisture ${x.moisture ?? '-'}%` })),
    ...activities.map(x=>({ date: x.date, type:'activity', text:`${x.type}: ${x.notes || ''} (₹${x.cost || 0})` })),
    ...diagnoses.map(x=>({ date: x.createdAt, type:'ai-diagnosis', text:`AI analysis (${x.mode} mode)` })),
    ...advisories.map(x=>({ date: x.createdAt, type:'advisory', text:`${x.title} [${x.status}]` })),
    ...harvests.map(x=>({ date: x.date, type:'harvest', text:`Harvest ${x.quantity} ${x.unit}` })),
    ...sales.map(x=>({ date: x.date, type:'sale', text:`Sold ${x.quantity} ${x.unit} @ ₹${x.rate} = ₹${x.gross} to ${x.buyer}` })),
  ].sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  res.json({ crop, timeline });
}));

// ---------- Mandi / marketplace / schemes / notifications ----------
app.get('/api/mandi', auth, wrap(async (req, res) => {
  const state = String(req.query.state || '').trim();
  const district = String(req.query.district || '').trim();
  let rows; let mode = 'demo';
  if (district) {
    // Jila dala hai: pehle asli LIVE bhav (Agmarknet, key ho to), nahi to DEMO.
    const live = await mandiPrices.liveDistrictPrices(state, district);
    if (live && live.length) { rows = live; mode = 'live'; }
    else rows = mandiPrices.demoDistrictPrices(state || 'Uttar Pradesh', district);
  } else {
    rows = await db.find('Mandi');
    if (state) rows = rows.filter(m => m.state === state);
  }
  const q = String(req.query.q || '').toLowerCase();
  if (q) rows = rows.filter(m => JSON.stringify(m).toLowerCase().includes(q));
  if (req.query.crop) rows = rows.filter(m => String(m.crop).toLowerCase() === String(req.query.crop).toLowerCase() || String(m.cropHi || '').toLowerCase() === String(req.query.crop).toLowerCase());
  if (req.query.sort === 'price-asc') rows.sort((a,b) => a.price - b.price);
  if (req.query.sort === 'price-desc') rows.sort((a,b) => b.price - a.price);
  res.json({
    items: rows, mode, state, district,
    disclaimer: mode === 'live'
      ? '🟢 LIVE bhav — Agmarknet (data.gov.in) sarkari data. Bikri se pehle mandi me bhav confirm kar lein.'
      : '🟡 Ye DEMO mandi bhav hai, asli bhav nahi. Asli bhav ke liye data.gov.in ki free API key backend/.env me DATA_GOV_IN_API_KEY me dalni hogi. Bikri ke liye mandi se bhav confirm karein.',
  });
}));
app.get('/api/marketplace', auth, wrap(async (req, res) => {
  let rows = await db.find('MarketplaceListing');
  const q = String(req.query.q || '').toLowerCase();
  if (q) rows = rows.filter(l => JSON.stringify(l).toLowerCase().includes(q));
  if (req.query.category) rows = rows.filter(l => l.category === req.query.category);
  if (req.query.sort === 'price-asc') rows.sort((a,b) => a.price - b.price);
  if (req.query.sort === 'price-desc') rows.sort((a,b) => b.price - a.price);
  res.json({ items: rows.map(l => ({ ...l, isMine: String(l.ownerId) === String(req.user.id) })), note: 'Yaha online payment nahi hota. Verified seller par saaf nishan dikhega.' });
}));
app.delete('/api/marketplace/:id', auth, wrap(async (req, res) => { await owned(req, 'MarketplaceListing', req.params.id); await db.remove('MarketplaceListing', req.params.id); res.json({ ok: true }); }));
app.post('/api/marketplace', auth, wrap(async (req, res) => {
  const { title, category, price } = req.body || {}; if (!title || !category || price === undefined) throw bad('Naam, prakar aur daam, teeno bharein. / Title, category and price are required.');
  const item = await db.insert('MarketplaceListing', { ownerId: req.user.id, title, category, price: Number(price), unit: req.body.unit || '₹', seller: req.body.seller || req.user.name, verifiedSeller: req.user.role === 'admin' ? !!req.body.verifiedSeller : false, description: req.body.description || '', isDemo: false });
  res.status(201).json({ item });
}));
app.get('/api/schemes', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const category = String(req.query.category || '').trim();
  let items = schemes;
  if (category) items = items.filter(x => x.category === category || x.categoryHi === category);
  if (q) items = items.filter(x => JSON.stringify(x).toLowerCase().includes(q));
  const categories = [...new Map(schemes.map(x => [x.category, { category: x.category, categoryHi: x.categoryHi }])).values()];
  res.json({ items, categories, total: items.length, disclaimer: 'Ye sirf jaankari hai, sarkari link ke saath. Yojana milegi ya nahi, ye sarkar tay karegi. Aavedan yaha se nahi bhejta.' });
});
app.get('/api/notifications', auth, wrap(async (req, res) => res.json({ items: await db.find('Notification', { userId: req.user.id }) })));
app.patch('/api/notifications/:id/read', auth, wrap(async (req, res) => { const n = await db.getById('Notification', req.params.id); if (!n || String(n.userId) !== String(req.user.id)) throw bad('Ye suchna nahi mili. Page dobara kholo. / This notification was not found.', 404); res.json({ item: await db.update('Notification', n.id, { read: true }) }); }));
app.delete('/api/notifications/:id', auth, wrap(async (req, res) => { const n = await db.getById('Notification', req.params.id); if (!n || String(n.userId) !== String(req.user.id)) throw bad('Ye suchna nahi mili. Page dobara kholo. / This notification was not found.', 404); await db.remove('Notification', n.id); res.json({ ok: true }); }));
app.delete('/api/notifications', auth, wrap(async (req, res) => { const rows = await db.find('Notification', { userId: req.user.id }); for (const n of rows) await db.remove('Notification', n.id); res.json({ ok: true, deleted: rows.length }); }));
app.post('/api/notifications/reminders', auth, wrap(async (req, res) => {
  const crops = await db.find('CropCycle', { ownerId: req.user.id });
  let created = 0;
  for (const c of crops.filter(x => x.status === 'active')) { await notify(req.user.id, 'reminder', `Crop monitoring: ${c.cropName}`, `Stage: ${c.stage}. Upload a fresh crop photo and record observation this week.`, 'monitor-' + c.id + '-' + new Date().toISOString().slice(0,10)); created++; }
  res.json({ ok: true, remindersForActiveCrops: created });
}));

// ---------- Admin / expert ----------
app.get('/api/admin/stats', auth, role('admin'), wrap(async (req, res) => {
  const names = ['User','Farm','Field','CropCycle','SoilReading','AIDiagnosis','Harvest','SaleTransaction','MarketplaceListing','AuditLog'];
  const counts = {}; for (const n of names) counts[n] = (await db.find(n)).length;
  res.json({ counts, database: db.dbMode(), aiMode: ext.aiMode() });
}));
app.get('/api/admin/users', auth, role('admin'), wrap(async (req, res) => res.json({ items: (await db.find('User')).map(publicUser) })));
app.get('/api/admin/audit-logs', auth, role('admin'), wrap(async (req, res) => res.json({ items: (await db.find('AuditLog')).slice(0, 100) })));
app.patch('/api/expert/diagnoses/:id/review', auth, role('expert','admin'), wrap(async (req, res) => {
  const d = await db.getById('AIDiagnosis', req.params.id); if (!d) throw bad('Ye photo jaanch nahi mili. Page dobara kholo. / This diagnosis was not found.', 404);
  res.json({ item: await db.update('AIDiagnosis', d.id, { reviewedBy: req.user.name, expertNote: req.body.note || 'Reviewed by expert' }) });
}));
app.use('/api', (req, res) => {
  // Ye rasta naye backend me hai hi nahi: matlab backend purana chal raha
  // hai ya galat folder se chala hai. Terminal me saaf log, page par saaf
  // Hindi message — generic "jankari nahi mili" nahi.
  console.warn(`⚠️ AgroSetu AI: ye rasta backend me nahi hai (${req.method} ${req.originalUrl}) — backend purana ho sakta hai, git pull karke restart karo`);
  res.status(404).json({ error: `Backend me ye rasta nahi hai (${req.method} ${req.originalUrl}). Backend purana chal raha hai: AgroSetu-AI folder me git pull karo, fir backend restart karo. / This route does not exist on the backend. Pull the latest code and restart the backend.` });
});
module.exports = app;

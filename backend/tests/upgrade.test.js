const { test, before, after } = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');
const db = require('../src/db');
const { seed } = require('../src/seed');
const logic = require('../src/services/logic');
const ext = require('../src/services/external');
let server, base, tokA, tokB, userA, farmId, fieldId, cropId, harvestId, saleId, diagId;
async function call(method, path, body, tok) {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let json; try { json = JSON.parse(text); } catch { json = { text }; }
  return { status: r.status, json, headers: r.headers };
}
before(async () => { delete process.env.GEMINI_API_KEY; db.resetMemory(); await seed(); server = app.listen(0); base = `http://127.0.0.1:${server.address().port}`; });
after(() => { ext.setGeminiClientFactoryForTest(null); delete process.env.GEMINI_API_KEY; server.close(); });

// ---- Registration one-to-one ----
test('register: missing fields rejected', async () => {
  for (const body of [{}, { name: 'A' }, { name: 'Ab', email: 'a@b.in' }, { email: 'a@b.in', password: 'abc123' }]) {
    const r = await call('POST', '/api/auth/register', body); assert.equal(r.status, 400, JSON.stringify(body));
  }
});
test('register: bad email rejected', async () => {
  for (const email of ['notanemail', 'a@b', 'a b@c.in', '@x.in']) {
    const r = await call('POST', '/api/auth/register', { name: 'Test User', email, password: 'abc123' }); assert.equal(r.status, 400, email);
  }
});
test('register: weak password rejected (short, letters-only, numbers-only)', async () => {
  for (const password of ['ab1', 'abcdef', '123456']) {
    const r = await call('POST', '/api/auth/register', { name: 'Test User', email: 'weak@agrosetu.in', password }); assert.equal(r.status, 400, password);
  }
  assert.ok(logic.validatePassword('abcdef')); assert.equal(logic.validatePassword('abc123'), null);
  assert.equal(logic.passwordStrength('Farmer@123').label, 'very strong');
});
test('register: confirm password mismatch rejected', async () => {
  const r = await call('POST', '/api/auth/register', { name: 'Test User', email: 'mm@agrosetu.in', password: 'abc123', confirmPassword: 'abc124' });
  assert.equal(r.status, 400); assert.match(r.json.error, /do not match/);
});
test('register: success, role farmer, admin cannot self-assign', async () => {
  const r = await call('POST', '/api/auth/register', { name: 'Farmer A', email: 'a@agrosetu.in', password: 'abc123', confirmPassword: 'abc123', role: 'admin' });
  assert.equal(r.status, 201); assert.equal(r.json.user.role, 'farmer'); tokA = r.json.token; userA = r.json.user;
  const e = await call('POST', '/api/auth/register', { name: 'Expert B', email: 'b@agrosetu.in', password: 'abc123', role: 'expert' });
  assert.equal(e.json.user.role, 'expert'); tokB = e.json.token;
});
test('register: duplicate email rejected (case-insensitive)', async () => {
  const r = await call('POST', '/api/auth/register', { name: 'Farmer A2', email: 'A@AGROSETU.IN', password: 'abc123' });
  assert.equal(r.status, 409); assert.match(r.json.error, /already exists/); assert.match(r.json.error, /Login karo/);
});
test('login: missing fields 400, wrong password 401, unknown email 401, correct 200', async () => {
  assert.equal((await call('POST', '/api/auth/login', {})).status, 400);
  assert.equal((await call('POST', '/api/auth/login', { email: 'a@agrosetu.in', password: 'wrong1' })).status, 401);
  assert.equal((await call('POST', '/api/auth/login', { email: 'nobody@agrosetu.in', password: 'abc123' })).status, 401);
  assert.equal((await call('POST', '/api/auth/login', { email: 'a@agrosetu.in', password: 'abc123' })).status, 200);
});
test('logout invalidates session token', async () => {
  const login = await call('POST', '/api/auth/login', { email: 'a@agrosetu.in', password: 'abc123' });
  const t = login.json.token;
  assert.equal((await call('GET', '/api/auth/me', null, t)).status, 200);
  assert.equal((await call('POST', '/api/auth/logout', {}, t)).status, 200);
  assert.equal((await call('GET', '/api/auth/me', null, t)).status, 401);
});

// ---- Forgot password one-to-one ----
test('forgot: unknown email same generic message, no token leaked', async () => {
  const known = await call('POST', '/api/auth/forgot-password', { email: 'a@agrosetu.in' });
  const unknown = await call('POST', '/api/auth/forgot-password', { email: 'ghost@agrosetu.in' });
  assert.equal(known.json.message, unknown.json.message);
  assert.ok(known.json.demoResetToken); assert.equal(unknown.json.demoResetToken, undefined);
});
test('forgot/reset: wrong token rejected, weak new password rejected', async () => {
  const f = await call('POST', '/api/auth/forgot-password', { email: 'a@agrosetu.in' });
  assert.equal((await call('POST', '/api/auth/reset-password', { email: 'a@agrosetu.in', token: 'wrongtoken', password: 'new123' })).status, 400);
  assert.equal((await call('POST', '/api/auth/reset-password', { email: 'a@agrosetu.in', token: f.json.demoResetToken, password: 'weak' })).status, 400);
});
test('forgot/reset: expired token rejected', async () => {
  const f = await call('POST', '/api/auth/forgot-password', { email: 'a@agrosetu.in' });
  await db.update('User', userA.id, { resetExpires: new Date(Date.now() - 1000).toISOString() });
  const r = await call('POST', '/api/auth/reset-password', { email: 'a@agrosetu.in', token: f.json.demoResetToken, password: 'new123' });
  assert.equal(r.status, 400); assert.match(r.json.error, /invalid or expired/);
});
test('forgot/reset: success, single-use, new password works, old rejected', async () => {
  const f = await call('POST', '/api/auth/forgot-password', { email: 'a@agrosetu.in' });
  assert.equal((await call('POST', '/api/auth/reset-password', { email: 'a@agrosetu.in', token: f.json.demoResetToken, password: 'new123', confirmPassword: 'new123' })).status, 200);
  assert.equal((await call('POST', '/api/auth/reset-password', { email: 'a@agrosetu.in', token: f.json.demoResetToken, password: 'again123' })).status, 400);
  assert.equal((await call('POST', '/api/auth/login', { email: 'a@agrosetu.in', password: 'abc123' })).status, 401);
  const login = await call('POST', '/api/auth/login', { email: 'a@agrosetu.in', password: 'new123' });
  assert.equal(login.status, 200); tokA = login.json.token;
});

// ---- Setup records for delete/report/camera tests ----
test('setup: farm-field-crop-soil(low NPK)-harvest-sale for A', async () => {
  farmId = (await call('POST', '/api/farms', { name: 'A Farm', latitude: 25.39, longitude: 82.57 }, tokA)).json.item.id;
  fieldId = (await call('POST', '/api/fields', { farmId, name: 'A Field' }, tokA)).json.item.id;
  cropId = (await call('POST', '/api/crops', { fieldId, cropName: 'Wheat', stage: 'vegetative' }, tokA)).json.item.id;
  const soil = await call('POST', '/api/soil', { fieldId, cropId, ph: 6.5, moisture: 18, nitrogen: 100, phosphorus: 5, potassium: 300 }, tokA);
  assert.equal(soil.status, 201);
  harvestId = (await call('POST', '/api/harvests', { cropId, quantity: 20, unit: 'quintal' }, tokA)).json.item.id;
  const sale = await call('POST', '/api/sales', { harvestId, buyer: 'Mandi', quantity: 12, rate: 2300, deductions: 600, transportCost: 1000 }, tokA);
  saleId = sale.json.item.id; assert.equal(sale.json.item.gross, 27600);
  await call('POST', '/api/expenses', { cropId, category: 'seed', amount: 3500 }, tokA);
});

// ---- Nutrient kami + camera/upload analysis ----
test('nutrient deficiency logic: low N/P, sufficient K, unknown without soil', () => {
  const n = logic.nutrientDeficiency({ nitrogen: 100, phosphorus: 5, potassium: 300, ph: 6.5, moisture: 18 });
  const by = Object.fromEntries(n.map(x => [x.nutrient, x.level]));
  assert.equal(by['Nitrogen (Urea)'], 'low'); assert.equal(by['Phosphorus (DAP/SSP)'], 'low');
  assert.equal(by['Potassium (MOP)'], 'sufficient'); assert.equal(by['Soil Moisture'], 'low');
  assert.match(n[0].message, /exact dose nahi/);
  assert.equal(logic.nutrientDeficiency(null)[0].level, 'unknown');
});
test('upload analysis demo flow: sections, nutrient kami from soil, thumbnail saved', async () => {
  const img = 'data:image/png;base64,iVBORw0KGgo=';
  const r = await call('POST', '/api/ai/analyze-image', { cropId, observation: 'leaves yellow spots', imageDataUrl: img, fileName: 'leaf.png', source: 'upload' }, tokA);
  assert.equal(r.status, 201); diagId = r.json.diagnosis.id;
  const res = r.json.diagnosis.result;
  assert.equal(r.json.diagnosis.mode, 'demo'); assert.match(res.limitations, /DEMO/);
  assert.ok(res.sections.diseasePossibility.length); assert.ok(res.sections.symptoms.length);
  assert.ok(res.sections.nutrientKami.some(m => /Nitrogen/.test(m)));
  assert.match(res.sections.khadGuidance, /exact matra|No exact/);
  assert.equal(res.soilUsed.nitrogen, 100);
  assert.equal(r.json.diagnosis.thumbnail, img);
  assert.ok(!JSON.stringify(res).match(/\d+\s?(ml|gram|kg)\s?(per|prati|\/)/i), 'no exact dosage');
});
test('camera source analysis accepted and labelled', async () => {
  const r = await call('POST', '/api/ai/analyze-image', { cropId, observation: 'keeda dikha', imageDataUrl: 'data:image/jpeg;base64,/9j/', fileName: 'camera-photo.jpg', source: 'camera' }, tokA);
  assert.equal(r.status, 201);
  const img = await db.getById('CropImage', r.json.diagnosis.imageId);
  assert.equal(img.source, 'camera');
});

// ---- Gemini mocked + fallback ----
test('gemini mocked: text + image use mock client, mode gemini', async () => {
  process.env.GEMINI_API_KEY = 'gemini-mock-key-123456';
  ext.setGeminiClientFactoryForTest(async () => ({ models: { generateContent: async ({ model }) => {
    assert.equal(model, 'gemini-2.5-flash'); return { text: 'Mock Gemini jawab: sinchai subah karein.' }; } } }));
  try {
    assert.equal(ext.aiMode(), 'gemini');
    const chat = await call('POST', '/api/ai/chat', { message: 'sinchai kab?', cropId }, tokA);
    assert.equal(chat.json.mode, 'gemini'); assert.equal(chat.json.isDemo, false); assert.match(chat.json.answer, /Mock Gemini/);
    const img = await call('POST', '/api/ai/analyze-image', { cropId, observation: 'yellow', imageDataUrl: 'data:image/png;base64,AA==' }, tokA);
    assert.equal(img.json.diagnosis.mode, 'gemini');
  } finally { ext.setGeminiClientFactoryForTest(null); delete process.env.GEMINI_API_KEY; }
});
test('gemini failure: labelled demo fallback, no crash', async () => {
  process.env.GEMINI_API_KEY = 'gemini-mock-key-123456';
  ext.setGeminiClientFactoryForTest(async () => ({ models: { generateContent: async () => { throw new Error('mock quota'); } } }));
  try {
    const chat = await call('POST', '/api/ai/chat', { message: 'sinchai kab?', cropId }, tokA);
    assert.equal(chat.status, 200); assert.equal(chat.json.isDemo, true); assert.match(chat.json.limitations, /Gemini call failed/);
    const img = await call('POST', '/api/ai/analyze-image', { cropId, observation: 'yellow' }, tokA);
    assert.equal(img.json.diagnosis.mode, 'demo'); assert.match(img.json.diagnosis.result.limitations, /Gemini call failed/);
  } finally { ext.setGeminiClientFactoryForTest(null); delete process.env.GEMINI_API_KEY; }
});
test('no key: demo fallback labelled everywhere', async () => {
  assert.equal(ext.aiMode(), 'demo');
  const chat = await call('POST', '/api/ai/chat', { message: 'mandi bhav?', cropId }, tokA);
  assert.equal(chat.json.isDemo, true); assert.match(chat.json.limitations, /DEMO/);
});

// ---- Chat history delete ----
test('chat history saved, single message delete, clear all, ownership', async () => {
  const h = await call('GET', '/api/ai/chat/history', null, tokA);
  assert.ok(h.json.items.length >= 2);
  const other = await call('DELETE', `/api/ai/chat/messages/${h.json.items[0].id}`, null, tokB);
  assert.equal(other.status, 403);
  assert.equal((await call('DELETE', `/api/ai/chat/messages/${h.json.items[0].id}`, null, tokA)).status, 200);
  const cleared = await call('DELETE', '/api/ai/chat/history', null, tokA);
  assert.ok(cleared.json.deleted >= 1);
  assert.equal((await call('GET', '/api/ai/chat/history', null, tokA)).json.items.length, 0);
});

// ---- Report ----
test('finance report matches finance summary + sirf PDF download, CSV nahi', async () => {
  const fin = await call('GET', '/api/finance/summary', null, tokA);
  const rep = await call('GET', '/api/reports/finance', null, tokA);
  assert.deepEqual(rep.json.report.summary, fin.json.summary);
  assert.equal(rep.json.report.summary.grossRevenue, 27600);
  assert.equal(rep.json.report.summary.estimatedNetReturn, 27600 - 3500 - 1000 - 600);
  const csv = await call('GET', '/api/reports/finance?format=csv', null, tokA);
  assert.ok(!String(csv.headers.get('content-type')).includes('text/csv'), 'CSV download nahi hona chahiye, sirf PDF');
  const pdfRes = await fetch(base + '/api/reports/finance?format=pdf', { headers: { Authorization: 'Bearer ' + tokA } });
  assert.equal(pdfRes.status, 200);
  assert.match(pdfRes.headers.get('content-type'), /application\/pdf/);
  assert.match(pdfRes.headers.get('content-disposition'), /agrosetu-finance-report\.pdf/);
  const pdf = Buffer.from(await pdfRes.arrayBuffer());
  assert.ok(pdf.subarray(0, 5).toString() === '%PDF-', 'seedhi PDF file aani chahiye');
  const pdfText = pdf.toString('latin1');
  for (const k of ['AgroSetu AI Finance Report', 'Agriculture:', 'Tareekh / Date:', 'IST', 'Vivaran / Detail', 'Matra / Rakam', 'Katai / Harvests', 'Bikri / Sales', 'Kharcha / Expenses', 'Anumanit shudh aamdani', 'Rs. 27,600', 'Shudh aamdani / Net', 'Aamdani aur kharcha / Money chart', 'Smart Farming', 'MediaBox [0 0 595.28 841.89]', '/Count 1']) assert.ok(pdfText.includes(k), 'PDF me missing: ' + k);
  assert.ok(!pdfText.includes('Kisan / Farmer'), 'PDF me purana Kisan / Farmer label nahi hona chahiye');
  // Margin check: har box A4 ke 34pt safe margin ke andar rahe, kuch kate nahi.
  for (const m of pdfText.matchAll(/([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+) re [fS]/g)) {
    const [x, y, w, h] = m.slice(1).map(Number);
    assert.ok(x >= 33.9 && y >= 33.9 && x + w <= 561.4 && y + h <= 808, `PDF box margin se bahar: ${m[0]}`);
  }
});
test('crop report calculations + nutrient + ownership', async () => {
  const r = await call('GET', `/api/reports/crop/${cropId}`, null, tokA);
  assert.equal(r.json.report.summary.remainingQuantity, 8);
  assert.equal(r.json.report.summary.estimatedNetReturn, 22500);
  assert.ok(r.json.report.nutrientDeficiency.some(n => n.level === 'low'));
  assert.equal((await call('GET', `/api/reports/crop/${cropId}`, null, tokB)).status, 403);
  const csv = await call('GET', `/api/reports/crop/${cropId}?format=csv`, null, tokA);
  assert.ok(!String(csv.headers.get('content-type')).includes('text/csv'), 'crop report me bhi CSV nahi, sirf PDF/print');
});

// ---- Search/filter/sort + dashboard ----
test('mandi crop filter + price sort; marketplace search/category/sort', async () => {
  const m = await call('GET', '/api/mandi?crop=Wheat&sort=price-asc', null, tokA);
  assert.ok(m.json.items.every(x => x.crop === 'Wheat'));
  assert.ok(m.json.items[0].price <= m.json.items[m.json.items.length - 1].price);
  const mp = await call('GET', '/api/marketplace?category=Seeds&sort=price-desc', null, tokA);
  assert.ok(mp.json.items.every(x => x.category === 'Seeds'));
});
test('dashboard chart, remaining harvest low-stock flag, recent activity', async () => {
  const d = await call('GET', '/api/dashboard', null, tokA);
  assert.equal(d.json.chart.length, 4);
  assert.equal(d.json.remainingHarvest[0].remainingQuantity, 8);
  assert.ok(Array.isArray(d.json.recentActivity));
});

// ---- Delete everywhere + ownership + cascade ----
test('delete ownership: B cannot delete A records', async () => {
  for (const path of [`/api/farms/${farmId}`, `/api/fields/${fieldId}`, `/api/crops/${cropId}`, `/api/harvests/${harvestId}`, `/api/sales/${saleId}`, `/api/ai/diagnoses/${diagId}`]) {
    assert.equal((await call('DELETE', path, null, tokB)).status, 403, path);
  }
});
test('delete soil/activity/expense/recommendation/notification/marketplace/diagnosis', async () => {
  const soilId = (await call('GET', '/api/soil', null, tokA)).json.items[0].id;
  assert.equal((await call('DELETE', `/api/soil/${soilId}`, null, tokA)).status, 200);
  const actId = (await call('POST', '/api/activities', { cropId, type: 'weeding', cost: 100 }, tokA)).json.item.id;
  assert.equal((await call('DELETE', `/api/activities/${actId}`, null, tokA)).status, 200);
  const expId = (await call('GET', '/api/expenses', null, tokA)).json.items[0].id;
  assert.equal((await call('DELETE', `/api/expenses/${expId}`, null, tokA)).status, 200);
  const recs = await call('POST', '/api/recommendations/generate', { cropId }, tokA);
  assert.equal((await call('DELETE', `/api/recommendations/${recs.json.items[0].id}`, null, tokA)).status, 200);
  const listingId = (await call('POST', '/api/marketplace', { title: 'A listing', category: 'Seeds', price: 100 }, tokA)).json.item.id;
  assert.equal((await call('DELETE', `/api/marketplace/${listingId}`, null, tokB)).status, 403);
  assert.equal((await call('DELETE', `/api/marketplace/${listingId}`, null, tokA)).status, 200);
  const notifs = await call('GET', '/api/notifications', null, tokA);
  if (notifs.json.items.length) assert.equal((await call('DELETE', `/api/notifications/${notifs.json.items[0].id}`, null, tokA)).status, 200);
  assert.equal((await call('DELETE', '/api/notifications', null, tokA)).status, 200);
  assert.equal((await call('DELETE', `/api/ai/diagnoses/${diagId}`, null, tokA)).status, 200);
  assert.equal((await call('GET', '/api/ai/diagnoses', null, tokA)).json.items.some(d => d.id === diagId), false);
});
test('delete sale restores remaining, delete harvest cascades sales', async () => {
  assert.equal((await call('DELETE', `/api/sales/${saleId}`, null, tokA)).status, 200);
  const h = (await call('GET', '/api/harvests', null, tokA)).json.items.find(x => x.id === harvestId);
  assert.equal(h.remainingQuantity, 20);
  const s2 = await call('POST', '/api/sales', { harvestId, buyer: 'B2', quantity: 5, rate: 2000 }, tokA);
  assert.equal((await call('DELETE', `/api/harvests/${harvestId}`, null, tokA)).status, 200);
  assert.equal((await call('GET', '/api/sales', null, tokA)).json.items.some(s => s.id === s2.json.item.id), false);
});
test('delete farm cascades field/crop/dependents, no orphans', async () => {
  assert.equal((await call('DELETE', `/api/farms/${farmId}`, null, tokA)).status, 200);
  assert.equal((await call('GET', '/api/fields', null, tokA)).json.items.some(f => f.id === fieldId), false);
  assert.equal((await call('GET', '/api/crops', null, tokA)).json.items.some(c => c.id === cropId), false);
  assert.equal((await call('GET', `/api/history/${cropId}`, null, tokA)).status, 404);
});
test('account delete: wrong confirm/password rejected, correct deletes + login fails', async () => {
  const reg = await call('POST', '/api/auth/register', { name: 'Delete Me', email: 'del@agrosetu.in', password: 'abc123' });
  const t = reg.json.token;
  await call('POST', '/api/farms', { name: 'Del Farm' }, t);
  assert.equal((await call('DELETE', '/api/auth/account', { password: 'abc123', confirm: 'yes' }, t)).status, 400);
  assert.equal((await call('DELETE', '/api/auth/account', { password: 'wrong1', confirm: 'DELETE' }, t)).status, 401);
  const ok = await call('DELETE', '/api/auth/account', { password: 'abc123', confirm: 'DELETE' }, t);
  assert.equal(ok.status, 200); assert.ok(ok.json.deletedRecords >= 1);
  assert.equal((await call('GET', '/api/auth/me', null, t)).status, 401);
  assert.equal((await call('POST', '/api/auth/login', { email: 'del@agrosetu.in', password: 'abc123' })).status, 401);
});
test('register: sirf naam/email/password, baaki profile baad me', async () => {
  const r = await call('POST', '/api/auth/register', { name: 'Chhota Register', email: 'chhota@agrosetu.in', password: 'abc123', confirmPassword: 'abc123' });
  assert.equal(r.status, 201); assert.equal(r.json.profileComplete, false);
  const p1 = await call('GET', '/api/profile', null, r.json.token);
  assert.equal(p1.json.profile.state, 'Uttar Pradesh'); assert.equal(p1.json.profile.district, 'Bhadohi');
  assert.equal(p1.json.profileComplete, false);
  const p2 = await call('PUT', '/api/profile', { mobile: '9876543210', village: 'Giriya', state: 'Uttar Pradesh', district: 'Prayagraj', farmLocation: 'Giriya' }, r.json.token);
  assert.equal(p2.status, 200); assert.equal(p2.json.profileComplete, true);
  assert.equal(p2.json.profile.district, 'Prayagraj');
});

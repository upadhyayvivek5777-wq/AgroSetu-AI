const { test, before, after } = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');
const db = require('../src/db');
const { seed } = require('../src/seed');
const logic = require('../src/services/logic');
const ext = require('../src/services/external');
let server, base, token, token2, farmId, fieldId, cropId, harvestId;
async function call(method, path, body, tok) {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, json: await r.json().catch(() => ({})) };
}
before(async () => { db.resetMemory(); await seed(); server = app.listen(0); base = `http://127.0.0.1:${server.address().port}`; });
after(() => server.close());

test('health endpoint', async () => { const r = await call('GET', '/api/health'); assert.equal(r.status, 200); assert.equal(r.json.ok, true); assert.equal(r.json.app, 'AgroSetu AI'); assert.equal(r.json.apiVersion, 20); assert.equal(r.json.googleOAuth, 'configured'); });
test('demo farmer login works, wrong password rejected', async () => {
  const ok = await call('POST', '/api/auth/login', { email: 'farmer@agrosetu.in', password: 'farmer123' });
  assert.equal(ok.status, 200); token = ok.json.token; assert.ok(token);
  const badLogin = await call('POST', '/api/auth/login', { email: 'farmer@agrosetu.in', password: 'wrong' });
  assert.equal(badLogin.status, 401);
});
test('register new farmer + duplicate rejected', async () => {
  const r = await call('POST', '/api/auth/register', { name: 'Test Farmer', email: 'test@agrosetu.in', password: 'test123' });
  assert.equal(r.status, 201); token2 = r.json.token;
  const dup = await call('POST', '/api/auth/register', { name: 'Test', email: 'test@agrosetu.in', password: 'test123' });
  assert.equal(dup.status, 409);
});
test('unauthenticated access blocked', async () => { const r = await call('GET', '/api/farms'); assert.equal(r.status, 401); });
test('farm -> field -> crop creation chain', async () => {
  const f = await call('POST', '/api/farms', { name: 'Test Farm', location: 'Bhadohi', latitude: 25.39, longitude: 82.57, area: 3, areaUnit: 'acre' }, token);
  assert.equal(f.status, 201); farmId = f.json.item.id;
  const fd = await call('POST', '/api/fields', { farmId, name: 'Field 1', area: 1.5, areaUnit: 'acre', soilType: 'Loamy' }, token);
  assert.equal(fd.status, 201); fieldId = fd.json.item.id;
  const c = await call('POST', '/api/crops', { fieldId, cropName: 'Wheat', variety: 'HD-2967', season: 'Rabi', sowingDate: '2026-11-15', stage: 'vegetative' }, token);
  assert.equal(c.status, 201); cropId = c.json.item.id; assert.equal(c.json.item.farmId, farmId);
});
test('data isolation: other farmer cannot access farm/crop/history', async () => {
  const r1 = await call('PUT', `/api/farms/${farmId}`, { name: 'Hacked' }, token2); assert.equal(r1.status, 403);
  const r2 = await call('GET', `/api/history/${cropId}`, null, token2); assert.equal(r2.status, 403);
  const r3 = await call('POST', '/api/fields', { farmId, name: 'Evil field' }, token2); assert.equal(r3.status, 403);
  const list = await call('GET', '/api/farms', null, token2); assert.equal(list.json.items.length, 0);
});
test('soil validation rejects pH 20, accepts valid reading', async () => {
  const badSoil = await call('POST', '/api/soil', { fieldId, cropId, ph: 20, moisture: 30 }, token); assert.equal(badSoil.status, 400);
  const ok = await call('POST', '/api/soil', { fieldId, cropId, ph: 6.8, moisture: 18, nitrogen: 120, phosphorus: 20, potassium: 200, temperature: 22 }, token);
  assert.equal(ok.status, 201); assert.equal(ok.json.item.source, 'Manual entry');
});
test('recommendations generated from soil (low moisture + low N) and status update', async () => {
  const r = await call('POST', '/api/recommendations/generate', { cropId }, token);
  assert.equal(r.status, 201); assert.ok(r.json.items.length >= 2);
  assert.ok(r.json.items.some(x => x.category === 'irrigation'));
  const p = await call('PATCH', `/api/recommendations/${r.json.items[0].id}`, { status: 'completed' }, token);
  assert.equal(p.json.item.status, 'completed');
});
test('AI demo image analysis is labelled demo with limitations, no dosage', async () => {
  const r = await call('POST', '/api/ai/analyze-image', { cropId, observation: 'leaves yellow with spots', fileName: 'leaf.jpg' }, token);
  assert.equal(r.status, 201); assert.equal(r.json.diagnosis.mode, 'demo');
  assert.match(r.json.diagnosis.result.limitations, /DEMO MODE/);
  assert.ok(!JSON.stringify(r.json).match(/\d+\s?(ml|gram|g)\s?(per|prati)/i));
});
test('AI demo chat answers with farm context', async () => {
  const r = await call('POST', '/api/ai/chat', { message: 'sinchai kab karu?', cropId }, token);
  assert.equal(r.status, 200); assert.match(r.json.answer, /Wheat/); assert.equal(r.json.isDemo, true);
});
test('weather failure handling (unit, mocked fetch)', async () => {
  await assert.rejects(() => ext.fetchWeather(25, 82, async () => ({ ok: false, status: 503 })), /503/);
  const ok = await ext.fetchWeather(25, 82, async () => ({ ok: true, json: async () => ({ current: { temperature_2m: 24, apparent_temperature: 25, relative_humidity_2m: 60, precipitation: 0, wind_speed_10m: 8 }, daily: { time: ['2026-12-24'], temperature_2m_max: [26], temperature_2m_min: [12], precipitation_sum: [0], precipitation_probability_max: [20] } }) }));
  assert.equal(ok.temperature, 24); assert.equal(ok.apparentTemperature, 25);
  assert.equal(ok.minTemp, 12); assert.equal(ok.maxTemp, 26); assert.equal(ok.rainChance, 20);
  assert.equal(ok.isDemo, false); assert.equal(ok.live, true); assert.match(ok.source, /LIVE/);
  await assert.rejects(() => ext.fetchWeather(25, 82, async () => ({ ok: true, json: async () => ({ current: {} }) })), /temperature/);
});
test('harvest partial sale, oversell prevention, gross calculation', async () => {
  const h = await call('POST', '/api/harvests', { cropId, quantity: 20, unit: 'quintal', date: '2027-04-08' }, token);
  assert.equal(h.status, 201); harvestId = h.json.item.id; assert.equal(h.json.item.remainingQuantity, 20);
  const s1 = await call('POST', '/api/sales', { harvestId, buyer: 'Test Mandi', quantity: 12, rate: 2300, deductions: 600, transportCost: 1000 }, token);
  assert.equal(s1.status, 201); assert.equal(s1.json.item.gross, 27600); assert.equal(s1.json.remainingQuantity, 8);
  const over = await call('POST', '/api/sales', { harvestId, buyer: 'Test Mandi', quantity: 9, rate: 2300 }, token);
  assert.equal(over.status, 400); assert.match(over.json.error, /Only 8/);
  const s2 = await call('POST', '/api/sales', { harvestId, buyer: 'Test Buyer', quantity: 8, rate: 2400 }, token);
  assert.equal(s2.status, 201); assert.equal(s2.json.remainingQuantity, 0);
});
test('financial summary net return calculation', async () => {
  await call('POST', '/api/expenses', { cropId, category: 'seed', amount: 3500 }, token);
  await call('POST', '/api/activities', { cropId, type: 'irrigation', cost: 800, notes: 'test' }, token);
  const r = await call('GET', '/api/finance/summary', null, token);
  const s = r.json.summary;
  // Demo seed: harvest 20, sale 12@2300 gross 27600 ded 600 transport 1000, expense 3500, activity 800
  // This test crop: harvest 20, sales 27600+19200, expense 3500, activity 800
  assert.equal(s.grossRevenue, 27600 + 27600 + 19200);
  assert.equal(s.estimatedNetReturn, logic.netReturn(s.grossRevenue, s.totalExpenses + s.transportExpenses, s.deductions));
  assert.match(s.note, /estimate/);
});
test('pure logic: gross, net, remaining, soil validation', () => {
  assert.equal(logic.grossValue(12, 2300), 27600);
  assert.equal(logic.netReturn(27600, 4300, 600), 22700);
  assert.equal(logic.remainingQty(20, [{ quantity: 12 }, { quantity: 8 }]), 0);
  assert.ok(logic.validateSoil({ ph: 15 }).length > 0);
  assert.equal(logic.validateSoil({ ph: 7, moisture: 40 }).length, 0);
});
test('forgot/reset password single-use token', async () => {
  const f = await call('POST', '/api/auth/forgot-password', { email: 'test@agrosetu.in' });
  assert.ok(f.json.demoResetToken);
  const r = await call('POST', '/api/auth/reset-password', { email: 'test@agrosetu.in', token: f.json.demoResetToken, password: 'newpass123' });
  assert.equal(r.status, 200);
  const reuse = await call('POST', '/api/auth/reset-password', { email: 'test@agrosetu.in', token: f.json.demoResetToken, password: 'again123' });
  assert.equal(reuse.status, 400);
  const login = await call('POST', '/api/auth/login', { email: 'test@agrosetu.in', password: 'newpass123' });
  assert.equal(login.status, 200);
});
test('mandi demo labelled, schemes official links, marketplace verified flag', async () => {
  const m = await call('GET', '/api/mandi?q=wheat', null, token);
  assert.ok(m.json.items.length >= 1); assert.ok(m.json.items.every(x => x.isDemo)); assert.match(m.json.disclaimer, /DEMO/);
  const sc = await call('GET', '/api/schemes'); assert.ok(sc.json.items[0].officialLink.startsWith('https://'));
  const mp = await call('GET', '/api/marketplace', null, token); assert.ok(mp.json.items.some(x => x.verifiedSeller) && mp.json.items.some(x => !x.verifiedSeller));
});
test('admin role protection + stats', async () => {
  const denied = await call('GET', '/api/admin/stats', null, token); assert.equal(denied.status, 403);
  const admin = await call('POST', '/api/auth/login', { email: 'admin@agrosetu.in', password: 'admin123' });
  const stats = await call('GET', '/api/admin/stats', null, admin.json.token);
  assert.equal(stats.status, 200); assert.ok(stats.json.counts.User >= 3);
});
test('google oauth default configured bina .env, galat token simple 401', async () => {
  const c = await call('GET', '/api/config'); assert.ok(c.json.googleClientId.endsWith('.apps.googleusercontent.com'));
  const r = await call('POST', '/api/auth/google', { idToken: 'x' }); assert.equal(r.status, 401); assert.match(r.json.error, /Google login confirm nahi hua/);
});
test('history timeline contains soil/activity/harvest/sale', async () => {
  const r = await call('GET', `/api/history/${cropId}`, null, token);
  const types = r.json.timeline.map(x => x.type);
  for (const t of ['soil','activity','harvest','sale','ai-diagnosis']) assert.ok(types.includes(t), t);
});

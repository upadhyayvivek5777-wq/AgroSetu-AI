const { test, before, after } = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');
const db = require('../src/db');
const { seed } = require('../src/seed');
const logic = require('../src/services/logic');
const INDIA = require('../src/indiaLocations.json');
let server, base, token, token2, wazanId;
async function call(method, path, body, tok) {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, json: await r.json().catch(() => ({})) };
}
before(async () => {
  db.resetMemory(); await seed(); server = app.listen(0); base = `http://127.0.0.1:${server.address().port}`;
  token = (await call('POST', '/api/auth/login', { email: 'farmer@agrosetu.in', password: 'farmer123' })).json.token;
  token2 = (await call('POST', '/api/auth/register', { name: 'Dusra Kisan', email: 'dusra@agrosetu.in', password: 'test123', state: 'Karnataka', district: 'Bengaluru Urban' })).json.token;
});
after(() => server.close());

test('wazan hisaab: 15 bori wala asli example sahi jodta hai', () => {
  const r = logic.wazanHisaab([75, 74.6, 71.5, 76, 72.5, 73, 74, 75, 75, 75.5, 71.5, 76, 75, 75.5, 72.5], 2500);
  assert.equal(r.bagCount, 15); assert.equal(r.totalKg, 1112.6);
  assert.equal(r.quintalPart, 11); assert.equal(r.kgPart, 12.6);
  assert.equal(r.totalQuintal, 11.126); assert.equal(r.totalMoney, 27815);
});
test('wazan hisaab: text list parse aur galat wazan reject', () => {
  assert.equal(logic.wazanHisaab('75, 74.600\n71.5', 2000).totalKg, 221.1);
  assert.ok(logic.wazanHisaab([], 2500).error);
  assert.ok(logic.wazanHisaab([75, 0], 2500).error);
  assert.ok(logic.wazanHisaab(['abc'], 2500).error);
  assert.equal(logic.wazanHisaab([100]).totalMoney, null);
});
test('wazan API: save server hisaab se, dusra kisan nahi dekh sakta, delete', async () => {
  const r = await call('POST', '/api/wazan', { cropName: 'Gehu', buyer: 'Bhadohi Mandi', ratePerQuintal: 2500, weights: [75, 74.6], totalMoney: 999999 }, token);
  assert.equal(r.status, 201); wazanId = r.json.item.id;
  assert.equal(r.json.item.totalKg, 149.6); assert.equal(r.json.item.totalMoney, 3740);
  const mine = await call('GET', '/api/wazan', null, token); assert.ok(mine.json.items.some(x => x.id === wazanId));
  const other = await call('GET', '/api/wazan', null, token2); assert.equal(other.json.items.length, 0);
  const hack = await call('DELETE', `/api/wazan/${wazanId}`, null, token2); assert.equal(hack.status, 403);
  const calc = await call('POST', '/api/wazan/calculate', { weights: '100 50', ratePerQuintal: 2000 }, token);
  assert.equal(calc.json.result.totalMoney, 3000);
  const bad = await call('POST', '/api/wazan', { weights: [0] }, token); assert.equal(bad.status, 400);
});
test('fasal calendar: din, stage, katai countdown sahi', () => {
  const c = logic.cropCalendar({ id: 'x', cropName: 'Gehu', stage: 'flowering', sowingDate: '2026-11-15', expectedHarvestDate: '2027-04-10' }, '2026-12-23');
  assert.equal(c.daysCompleted, 38); assert.equal(c.daysToHarvest, 108);
  assert.equal(c.nextStage, 'fruiting'); assert.equal(c.progressPercent, 26);
  const soon = logic.cropCalendar({ id: 'y', cropName: 'Dhan', stage: 'maturity', sowingDate: '2026-07-01', expectedHarvestDate: '2026-12-30' }, '2026-12-23');
  assert.match(soon.reminder, /7 din/);
  const noDate = logic.cropCalendar({ id: 'z', cropName: 'Sarso', stage: 'sowing' }, '2026-12-23');
  assert.equal(noDate.daysCompleted, null); assert.match(noDate.reminder, /Buwai ki date/);
});
test('crop-calendar API + dashboard today/wazan summary', async () => {
  const cal = await call('GET', '/api/crop-calendar', null, token);
  assert.equal(cal.status, 200); assert.ok(Array.isArray(cal.json.items));
  const dash = await call('GET', '/api/dashboard', null, token);
  assert.ok(dash.json.todaySummary); assert.ok(dash.json.wazanSummary.records >= 1);
  assert.ok(Array.isArray(dash.json.cropCalendar));
  const del = await call('DELETE', `/api/wazan/${wazanId}`, null, token); assert.equal(del.status, 200);
});
test('state-district data: 36 rajya/UT, Prayagraj-Bhadohi UP me, Bengaluru Karnataka me', () => {
  assert.equal(Object.keys(INDIA).length, 36);
  assert.ok(Object.values(INDIA).reduce((n, d) => n + d.length, 0) > 750);
  assert.equal(INDIA['Uttar Pradesh'].length, 75);
  assert.ok(INDIA['Uttar Pradesh'].includes('Prayagraj'));
  assert.ok(INDIA['Uttar Pradesh'].includes('Bhadohi'));
  assert.ok(INDIA['Uttar Pradesh'].includes('Ayodhya'));
  assert.ok(!INDIA['Uttar Pradesh'].includes('Allahabad'));
  assert.ok(INDIA['Karnataka'].includes('Bengaluru Urban'));
  assert.ok(!INDIA['Karnataka'].includes('Prayagraj'));
});
test('locations API + register/profile/farm state-district validation', async () => {
  const loc = await call('GET', '/api/locations');
  assert.equal(loc.json.states.length, 36); assert.ok(loc.json.totalDistricts > 750);
  const prof = await call('GET', '/api/profile', null, token2);
  assert.equal(prof.json.profile.state, 'Karnataka'); assert.equal(prof.json.profile.district, 'Bengaluru Urban');
  const wrong = await call('PUT', '/api/profile', { state: 'Karnataka', district: 'Prayagraj' }, token2);
  assert.equal(wrong.status, 400);
  const right = await call('PUT', '/api/profile', { state: 'Uttar Pradesh', district: 'Prayagraj' }, token2);
  assert.equal(right.status, 200);
  const farmBad = await call('POST', '/api/farms', { name: 'Galat Farm', state: 'Uttar Pradesh', district: 'Bengaluru Urban' }, token);
  assert.equal(farmBad.status, 400);
  const farmOk = await call('POST', '/api/farms', { name: 'Prayagraj Farm', village: 'Test', state: 'Uttar Pradesh', district: 'Prayagraj' }, token);
  assert.equal(farmOk.status, 201); assert.equal(farmOk.json.item.district, 'Prayagraj');
});
test('mandi state/district filter', async () => {
  const up = await call('GET', '/api/mandi?state=Uttar%20Pradesh&district=Bhadohi', null, token);
  assert.ok(up.json.items.length >= 1); assert.ok(up.json.items.every(m => m.district === 'Bhadohi'));
  const ka = await call('GET', '/api/mandi?state=Karnataka', null, token);
  assert.equal(ka.json.items.length, 0);
});

test('mera data export: apna data mile, password na mile, dusre ka na mile', async () => {
  const r = await call('GET', '/api/my-data', null, token);
  assert.equal(r.status, 200); assert.equal(r.json.app, 'AgroSetu AI');
  assert.ok(r.json.counts.Farm >= 1); assert.ok(Array.isArray(r.json.data.ChatMessage));
  assert.ok(!JSON.stringify(r.json).includes('passwordHash'));
  const noAuth = await call('GET', '/api/my-data'); assert.equal(noAuth.status, 401);
});
test('AI chat kuch bhi: sinchai, spray, yojana, beej, data Hindi jawab', () => {
  for (const [q, word] of [['sinchai kab karu','Sinchai'],['aaj spray karu ya nahi','Spray'],['sarkari yojana kaun si hai','Yojana'],['beej buwai se pehle','Buwai'],['mera data save kaise karu','download'],['patte peele ho rahe hain','photo jaanch']]) {
    const r = logic.demoChat(q, {}); assert.match(r.answer, new RegExp(word, 'i')); assert.equal(r.isDemo, true);
  }
});

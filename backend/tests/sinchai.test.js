const { test, before, after } = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');
const db = require('../src/db');
const { seed } = require('../src/seed');
const logic = require('../src/services/logic');
let server, base, token;
async function call(method, path, body, tok) {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, json: await r.json().catch(() => ({})) };
}
before(async () => {
  db.resetMemory(); await seed(); server = app.listen(0); base = `http://127.0.0.1:${server.address().port}`;
  const reg = await call('POST', '/api/auth/register', { name: 'Sinchai Farmer', email: 'sinchai-' + Date.now() + '@test.in', password: 'test1234' });
  token = reg.json.token;
});
after(() => server.close());

test('sinchai salah: sookhi mitti me paani dein, wajah aur sahi samay', () => {
  const sc = logic.DEMO_IRRIGATION_SCENARIOS['sookhi-mitti'];
  const a = logic.irrigationAdvice(sc.weather, sc.soilMoisture, { hourIST: 7 });
  assert.equal(a.decision, 'paani-dein'); assert.equal(a.shouldIrrigate, true);
  assert.match(a.title, /paani dein/); assert.ok(a.reasons.some(r => /sookhi/.test(r)));
  assert.match(a.bestTime, /subah/); assert.equal(a.isDemo, true);
  assert.match(a.note, /exact matra yaha nahi/);
});
test('sinchai salah: baarish ane wali aur geeli mitti me ruk jayein', () => {
  const rain = logic.DEMO_IRRIGATION_SCENARIOS['baarish-ane-wali'];
  const a = logic.irrigationAdvice(rain.weather, rain.soilMoisture);
  assert.equal(a.decision, 'ruk-jayein'); assert.ok(a.reasons.some(r => /baarish/.test(r)));
  const wet = logic.DEMO_IRRIGATION_SCENARIOS['geeli-mitti'];
  const b = logic.irrigationAdvice(wet.weather, wet.soilMoisture);
  assert.equal(b.decision, 'ruk-jayein'); assert.ok(b.reasons.some(r => /geeli/.test(r)));
  const noData = logic.irrigationAdvice({ rainfall: 0, forecastRain: 0, rainChance: 10 }, null);
  assert.equal(noData.decision, 'check-karein');
});
test('sinchai API: login band, demo labelled, bina data salah nahi', async () => {
  assert.equal((await call('GET', '/api/irrigation-advice')).status, 401);
  const demo = await call('POST', '/api/irrigation-advice/check', { scenario: 'sookhi-mitti' }, token);
  assert.equal(demo.status, 200); assert.equal(demo.json.advice.decision, 'paani-dein');
  assert.equal(demo.json.advice.isDemo, true); assert.match(demo.json.advice.source, /DEMO/);
  const empty = await call('POST', '/api/irrigation-advice/check', {}, token);
  assert.equal(empty.status, 400);
  const badMoisture = await call('POST', '/api/irrigation-advice/check', { soilMoisture: 150 }, token);
  assert.equal(badMoisture.status, 400);
  const main = await call('GET', '/api/irrigation-advice', null, token);
  assert.equal(main.status, 200); assert.equal(main.json.advice, null);
  assert.equal(main.json.needsLocation, true); assert.match(main.json.message, /location dalo/);
});
test('bug fix: galat location, galat date/stage, bina mausam spray salah band', async () => {
  const badFarm = await call('POST', '/api/farms', { name: 'Galat Khet', latitude: 999, longitude: 999 }, token);
  assert.equal(badFarm.status, 400); assert.match(badFarm.json.error, /location sahi nahi/);
  const farm = await call('POST', '/api/farms', { name: 'Sahi Khet', latitude: 25.4, longitude: 82.5 }, token);
  assert.equal(farm.status, 201);
  const field = await call('POST', '/api/fields', { farmId: farm.json.item.id, name: 'Plot 1' }, token);
  const badCrop = await call('POST', '/api/crops', { fieldId: field.json.item.id, cropName: 'Gehu', sowingDate: '2026-13-45' }, token);
  assert.equal(badCrop.status, 400); assert.match(badCrop.json.error, /Date sahi/);
  const reverse = await call('POST', '/api/crops', { fieldId: field.json.item.id, cropName: 'Gehu', sowingDate: '2026-11-15', expectedHarvestDate: '2026-01-01' }, token);
  assert.equal(reverse.status, 400); assert.match(reverse.json.error, /buwai ki date ke baad/);
  const badStage = await call('POST', '/api/crops', { fieldId: field.json.item.id, cropName: 'Gehu', stage: 'bogus' }, token);
  assert.equal(badStage.status, 400);
  const good = await call('POST', '/api/crops', { fieldId: field.json.item.id, cropName: 'Gehu', sowingDate: '2026-11-15', expectedHarvestDate: '2027-04-15', stage: 'vegetative' }, token);
  assert.equal(good.status, 201);
  const badWeather = await call('GET', '/api/weather?lat=abc&lon=xyz', null, token);
  assert.equal(badWeather.status, 400);
  const emptySpray = await call('POST', '/api/spray-advice/check', {}, token);
  assert.equal(emptySpray.status, 400); assert.match(emptySpray.json.error, /Bina mausam/);
});

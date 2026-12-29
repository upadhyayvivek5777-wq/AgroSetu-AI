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
  const reg = await call('POST', '/api/auth/register', { name: 'Paudha Farmer', email: 'paudha-' + Date.now() + '@test.in', password: 'test1234' });
  token = reg.json.token;
});
after(() => server.close());
test('paudha hisaab: 1 acre 60x20cm = 33723, 5% extra, galat doori band', () => {
  const a = logic.plantCalc(1, 'acre', 60, 20);
  assert.equal(a.totalPlants, 33723); assert.equal(a.withExtra, 35410); assert.equal(a.isDemo, true);
  assert.match(a.note, /Medh/);
  const h = logic.plantCalc(1, 'hectare', 100, 100);
  assert.equal(h.totalPlants, 10000);
  assert.equal(logic.plantCalc(1, 'acre', 0, 20), null);
  assert.equal(logic.plantCalc(0, 'acre', 60, 20), null);
  assert.equal(logic.plantCalc(1, 'acre', 60, 2000), null);
});
test('paudha API: login band, sahi hisaab, galat par error', async () => {
  assert.equal((await call('POST', '/api/plant-calc', { area: 1, rowSpacingCm: 60, plantSpacingCm: 20 })).status, 401);
  const ok = await call('POST', '/api/plant-calc', { area: 1, unit: 'acre', rowSpacingCm: 60, plantSpacingCm: 20 }, token);
  assert.equal(ok.status, 200); assert.equal(ok.json.result.totalPlants, 33723);
  assert.equal((await call('POST', '/api/plant-calc', { area: 1, rowSpacingCm: 0, plantSpacingCm: 20 }, token)).status, 400);
});

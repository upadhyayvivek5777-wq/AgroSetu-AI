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
  const reg = await call('POST', '/api/auth/register', { name: 'Khad Farmer', email: 'khad-' + Date.now() + '@test.in', password: 'test1234' });
  token = reg.json.token;
});
after(() => server.close());
test('khad bori: 2.5 acre x 50 kg = 125 kg, 3 bori kharidni, kharcha, bina daam kharcha nahi', () => {
  const a = logic.khadCalc(2.5, 'acre', 50, 50, 300);
  assert.equal(a.totalKg, 125); assert.equal(a.fullBags, 2); assert.equal(a.remainingKg, 25);
  assert.equal(a.bagsToBuy, 3); assert.equal(a.totalCost, 900);
  assert.equal(a.isDemo, true); assert.match(a.note, /dose nahi batata/);
  const exact = logic.khadCalc(2, 'acre', 50);
  assert.equal(exact.bagsToBuy, 2); assert.equal(exact.remainingKg, 0); assert.equal(exact.totalCost, null);
  assert.equal(logic.khadCalc(0, 'acre', 50), null);
  assert.equal(logic.khadCalc(1, 'acre', 0), null);
  assert.equal(logic.khadCalc(1, 'acre', 50, 0), null);
  assert.equal(logic.khadCalc(1, 'acre', 50, 50, -5), null);
});
test('khad API: login band, sahi hisaab, galat par error', async () => {
  assert.equal((await call('POST', '/api/khad-calc', { area: 1, kgPerAcre: 50 })).status, 401);
  const ok = await call('POST', '/api/khad-calc', { area: 2.5, unit: 'acre', kgPerAcre: 50, bagKg: 50, pricePerBag: 300 }, token);
  assert.equal(ok.status, 200); assert.equal(ok.json.result.bagsToBuy, 3); assert.equal(ok.json.result.totalCost, 900);
  assert.equal((await call('POST', '/api/khad-calc', { area: 1, kgPerAcre: 0 }, token)).status, 400);
});

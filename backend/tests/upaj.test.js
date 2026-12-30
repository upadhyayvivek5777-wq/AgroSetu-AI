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
  const reg = await call('POST', '/api/auth/register', { name: 'Upaj Farmer', email: 'upaj-' + Date.now() + '@test.in', password: 'test1234' });
  token = reg.json.token;
});
after(() => server.close());
test('upaj andaz: 2 acre x 15 quintal = 30 quintal, paisa, bina rate paisa nahi', () => {
  const a = logic.yieldCalc(2, 'acre', 15, 2500);
  assert.equal(a.totalQuintal, 30); assert.equal(a.totalKg, 3000); assert.equal(a.totalMoney, 75000);
  assert.equal(a.isDemo, true); assert.match(a.note, /sirf andaz/);
  const noRate = logic.yieldCalc(1, 'hectare', 10);
  assert.equal(noRate.totalMoney, null); assert.ok(noRate.totalQuintal > 24);
  assert.equal(logic.yieldCalc(0, 'acre', 15, 2500), null);
  assert.equal(logic.yieldCalc(1, 'acre', 0, 2500), null);
  assert.equal(logic.yieldCalc(1, 'acre', 15, -5), null);
});
test('upaj API: login band, sahi hisaab, galat par error', async () => {
  assert.equal((await call('POST', '/api/yield-calc', { area: 2, quintalPerAcre: 15 })).status, 401);
  const ok = await call('POST', '/api/yield-calc', { area: 2, unit: 'acre', quintalPerAcre: 15, ratePerQuintal: 2500 }, token);
  assert.equal(ok.status, 200); assert.equal(ok.json.result.totalQuintal, 30); assert.equal(ok.json.result.totalMoney, 75000);
  assert.equal((await call('POST', '/api/yield-calc', { area: 2, quintalPerAcre: 0 }, token)).status, 400);
});

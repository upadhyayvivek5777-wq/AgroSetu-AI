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
  const reg = await call('POST', '/api/auth/register', { name: 'Beej Farmer', email: 'beej-' + Date.now() + '@test.in', password: 'test1234' });
  token = reg.json.token;
});
after(() => server.close());
test('beej hisaab: gehu 2 acre = 80 kg, hectare badlav, galat input band', () => {
  const a = logic.seedCalc('gehu', 2, 'acre');
  assert.equal(a.totalKg, 80); assert.equal(a.isDemo, true); assert.match(a.note, /packet/);
  const h = logic.seedCalc('sarso', 1, 'hectare');
  assert.ok(h.totalKg >= 4.9 && h.totalKg < 5);
  assert.equal(logic.seedCalc('unknown', 1, 'acre'), null);
  assert.equal(logic.seedCalc('gehu', -1, 'acre'), null);
});
test('beej API: login band, sahi hisaab, galat par error', async () => {
  assert.equal((await call('POST', '/api/seed-calc', { crop: 'gehu', area: 1 })).status, 401);
  const ok = await call('POST', '/api/seed-calc', { crop: 'gehu', area: 2, unit: 'acre' }, token);
  assert.equal(ok.status, 200); assert.equal(ok.json.result.totalKg, 80);
  assert.equal((await call('POST', '/api/seed-calc', { crop: 'gehu', area: 0 }, token)).status, 400);
});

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
  const reg = await call('POST', '/api/auth/register', { name: 'Dhulai Farmer', email: 'dhulai-' + Date.now() + '@test.in', password: 'test1234' });
  token = reg.json.token;
});
after(() => server.close());
test('dhulai: 20 quintal, 2 chakkar x 1500 = 3000, extra jodne par kul, galat par null', () => {
  const a = logic.dhulaiCalc(20, 2, 1500);
  assert.equal(a.transportCost, 3000); assert.equal(a.totalCost, 3000); assert.equal(a.perQuintalCost, 150);
  assert.equal(a.isDemo, true); assert.match(a.note, /kiraya pakka/); assert.match(a.source, /LIVE kiraya nahi/);
  const b = logic.dhulaiCalc(20, 2, 1500, 400);
  assert.equal(b.totalCost, 3400); assert.equal(b.extraCost, 400); assert.equal(b.perQuintalCost, 170);
  assert.equal(logic.dhulaiCalc(0, 2, 1500), null);
  assert.equal(logic.dhulaiCalc(20, 0, 1500), null);
  assert.equal(logic.dhulaiCalc(20, 1.5, 1500), null);
  assert.equal(logic.dhulaiCalc(20, 2, 0), null);
  assert.equal(logic.dhulaiCalc(20, 2, 1500, -100), null);
});
test('dhulai API: login band, sahi hisaab, galat par error', async () => {
  assert.equal((await call('POST', '/api/dhulai-calc', { quintal: 20, trips: 2, ratePerTrip: 1500 })).status, 401);
  const ok = await call('POST', '/api/dhulai-calc', { quintal: 20, trips: 2, ratePerTrip: 1500, extraCost: 400 }, token);
  assert.equal(ok.status, 200); assert.equal(ok.json.result.totalCost, 3400); assert.equal(ok.json.live, false);
  assert.equal((await call('POST', '/api/dhulai-calc', { quintal: 20, trips: 2, ratePerTrip: 0 }, token)).status, 400);
});

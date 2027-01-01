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
  const reg = await call('POST', '/api/auth/register', { name: 'Bhandaran Farmer', email: 'bhandaran-' + Date.now() + '@test.in', password: 'test1234' });
  token = reg.json.token;
});
after(() => server.close());
test('bhandaran: 20 quintal x 3 mahine x 30 = 1800, extra jodne par kul, galat par null', () => {
  const a = logic.bhandaranCalc(20, 3, 30);
  assert.equal(a.rentCost, 1800); assert.equal(a.totalCost, 1800); assert.equal(a.perQuintalCost, 90);
  assert.equal(a.isDemo, true); assert.match(a.note, /rasid pakki/); assert.match(a.source, /LIVE kiraya nahi/);
  const b = logic.bhandaranCalc(20, 3, 30, 400);
  assert.equal(b.totalCost, 2200); assert.equal(b.extraCost, 400); assert.equal(b.perQuintalCost, 110);
  assert.equal(logic.bhandaranCalc(0, 3, 30), null);
  assert.equal(logic.bhandaranCalc(20, 0, 30), null);
  assert.equal(logic.bhandaranCalc(20, 3, 0), null);
  assert.equal(logic.bhandaranCalc(20, 3, 30, -100), null);
});
test('bhandaran API: login band, sahi hisaab, galat par error', async () => {
  assert.equal((await call('POST', '/api/bhandaran-calc', { quintal: 20, months: 3, ratePerQuintalMonth: 30 })).status, 401);
  const ok = await call('POST', '/api/bhandaran-calc', { quintal: 20, months: 3, ratePerQuintalMonth: 30, extraCost: 400 }, token);
  assert.equal(ok.status, 200); assert.equal(ok.json.result.totalCost, 2200); assert.equal(ok.json.live, false);
  assert.equal((await call('POST', '/api/bhandaran-calc', { quintal: 20, months: 3, ratePerQuintalMonth: 0 }, token)).status, 400);
});

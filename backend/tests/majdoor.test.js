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
  const reg = await call('POST', '/api/auth/register', { name: 'Majdoor Farmer', email: 'majdoor-' + Date.now() + '@test.in', password: 'test1234' });
  token = reg.json.token;
});
after(() => server.close());
test('majdoor: 5 mazdoor x 2 din x 400 = 4000, extra jodne par kul, galat par null', () => {
  const a = logic.majdoorCalc(5, 2, 400);
  assert.equal(a.workerDays, 10); assert.equal(a.wageCost, 4000); assert.equal(a.totalCost, 4000);
  assert.equal(a.isDemo, true); assert.match(a.note, /mazdoori pakki/);
  const b = logic.majdoorCalc(5, 2, 400, 500);
  assert.equal(b.totalCost, 4500); assert.equal(b.extraCost, 500);
  const half = logic.majdoorCalc(4, 0.5, 400);
  assert.equal(half.workerDays, 2); assert.equal(half.totalCost, 800);
  assert.equal(logic.majdoorCalc(0, 2, 400), null);
  assert.equal(logic.majdoorCalc(2.5, 2, 400), null);
  assert.equal(logic.majdoorCalc(5, 0, 400), null);
  assert.equal(logic.majdoorCalc(5, 2, 0), null);
  assert.equal(logic.majdoorCalc(5, 2, 400, -100), null);
});
test('majdoor API: login band, sahi hisaab, galat par error', async () => {
  assert.equal((await call('POST', '/api/majdoor-calc', { workers: 5, days: 2, dailyWage: 400 })).status, 401);
  const ok = await call('POST', '/api/majdoor-calc', { workers: 5, days: 2, dailyWage: 400, extraCost: 500 }, token);
  assert.equal(ok.status, 200); assert.equal(ok.json.result.totalCost, 4500);
  assert.equal((await call('POST', '/api/majdoor-calc', { workers: 5, days: 2, dailyWage: 0 }, token)).status, 400);
});

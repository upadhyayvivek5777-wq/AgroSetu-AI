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
  const reg = await call('POST', '/api/auth/register', { name: 'Naap Farmer', email: 'naap-' + Date.now() + '@test.in', password: 'test1234' });
  token = reg.json.token;
});
after(() => server.close());
test('khet naap: 200x100 feet = 0.459 acre, meter, galat band', () => {
  const a = logic.landCalc(200, 100, 'feet');
  assert.equal(a.sqFt, 20000); assert.equal(a.acres, 0.459); assert.equal(a.isDemo, true);
  assert.match(a.note, /lekhpal/);
  const m = logic.landCalc(100, 100, 'meter');
  assert.equal(m.hectares, 1);
  assert.equal(logic.landCalc(0, 100, 'feet'), null);
  assert.equal(logic.landCalc(200, -5, 'feet'), null);
});
test('naap API + AI chat: peeli patti samjhe, khaali sawal band', async () => {
  assert.equal((await call('POST', '/api/land-calc', { length: 200, width: 100 })).status, 401);
  const ok = await call('POST', '/api/land-calc', { length: 200, width: 100, unit: 'feet' }, token);
  assert.equal(ok.status, 200); assert.equal(ok.json.result.acres, 0.459);
  assert.equal((await call('POST', '/api/land-calc', { length: 0, width: 100 }, token)).status, 400);
  const chat = await call('POST', '/api/ai/chat', { message: 'gehu me peeli patti kyu hoti hai' }, token);
  assert.equal(chat.status, 200); assert.match(chat.json.answer, /photo jaanch/);
  assert.equal((await call('POST', '/api/ai/chat', { message: '   ' }, token)).status, 400);
});

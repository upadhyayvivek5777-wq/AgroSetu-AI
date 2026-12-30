const { test, before, after } = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');
const db = require('../src/db');
const { seed } = require('../src/seed');
let server, base;
async function call(method, path, body, tok) {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, json: await r.json().catch(() => ({})) };
}
before(async () => { db.resetMemory(); await seed(); server = app.listen(0); base = `http://127.0.0.1:${server.address().port}`; });
after(() => server.close());

test('email ID login: bade akshar aur space ke saath bhi chale', async () => {
  const r = await call('POST', '/api/auth/login', { email: '  Farmer@AgroSetu.IN ', password: ' farmer123 ' });
  assert.equal(r.status, 200); assert.ok(r.json.token);
});
test('register space wale password ke baad saaf password se login', async () => {
  const reg = await call('POST', '/api/auth/register', { name: ' Auth Farmer ', email: ' Auth@Test.in ', password: ' auth1234 ', confirmPassword: 'auth1234' });
  assert.equal(reg.status, 201);
  assert.equal((await call('POST', '/api/auth/login', { email: 'auth@test.in', password: 'auth1234' })).status, 200);
});
test('forgot: khaali/galat email par saaf error, sahi par DEMO saaf likha', async () => {
  assert.equal((await call('POST', '/api/auth/forgot-password', {})).status, 400);
  assert.equal((await call('POST', '/api/auth/forgot-password', { email: 'galat' })).status, 400);
  const unknown = await call('POST', '/api/auth/forgot-password', { email: 'koi@nahi.in' });
  assert.equal(unknown.status, 200); assert.match(unknown.json.message, /DEMO: asli email nahi jata/);
  assert.equal(unknown.json.demoResetToken, undefined);
});
test('reset ke baad purana login band, naya password chale', async () => {
  const oldTok = (await call('POST', '/api/auth/login', { email: 'auth@test.in', password: 'auth1234' })).json.token;
  const f = await call('POST', '/api/auth/forgot-password', { email: 'AUTH@test.in' });
  assert.ok(f.json.demoResetToken); assert.match(f.json.note, /DEMO/);
  assert.equal((await call('POST', '/api/auth/reset-password', { email: 'auth@test.in', token: f.json.demoResetToken, password: ' naya1234 ', confirmPassword: 'naya1234' })).status, 200);
  assert.equal((await call('GET', '/api/auth/me', null, oldTok)).status, 401);
  assert.equal((await call('POST', '/api/auth/login', { email: 'auth@test.in', password: 'auth1234' })).status, 401);
  assert.equal((await call('POST', '/api/auth/login', { email: 'auth@test.in', password: 'naya1234' })).status, 200);
});

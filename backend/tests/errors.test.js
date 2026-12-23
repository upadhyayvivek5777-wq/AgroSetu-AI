const { test, before, after } = require('node:test');
const assert = require('node:assert');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const db = require('../src/db');
const { seed } = require('../src/seed');
let server, base, token;
async function call(method, path, body, tok) {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, json: await r.json().catch(() => ({})) };
}
before(async () => {
  db.resetMemory(); await seed(); server = app.listen(0); base = `http://127.0.0.1:${server.address().port}`;
  token = (await call('POST', '/api/auth/login', { email: 'farmer@agrosetu.in', password: 'farmer123' })).json.token;
});
after(() => server.close());

test('galat rasta: 404 ke saath saaf Hindi message, generic nahi', async () => {
  const r = await call('GET', '/api/ye-rasta-hai-hi-nahi', null, token);
  assert.equal(r.status, 404);
  assert.match(r.json.error, /Backend me ye rasta nahi hai/);
  assert.match(r.json.error, /git pull/);
  assert.doesNotMatch(r.json.error, /Ye jankari nahi mili/);
});
test('purana login token (user database me nahi): 401 dobara login, 404 nahi', async () => {
  const secret = process.env.JWT_SECRET || 'agrosetu-dev-secret-change-in-production';
  const purana = jwt.sign({ id: 'purana-user-id-jo-db-me-nahi', email: 'purana@test.in', role: 'farmer', name: 'Purana' }, secret, { expiresIn: '7d' });
  for (const path of ['/api/dashboard', '/api/profile', '/api/notifications', '/api/mandi']) {
    const r = await call('GET', path, null, purana);
    assert.equal(r.status, 401, path);
    assert.match(r.json.error, /Dobara login karo/);
  }
});
test('login/dashboard flow ke saare main route 200, koi 404 nahi', async () => {
  for (const path of ['/api/health', '/api/config', '/api/auth/me', '/api/profile', '/api/dashboard',
    '/api/finance/summary', '/api/notifications', '/api/mandi', '/api/marketplace', '/api/schemes',
    '/api/wazan', '/api/crop-calendar', '/api/farms', '/api/fields', '/api/crops']) {
    const r = await call('GET', path, null, token);
    assert.equal(r.status, 200, path);
  }
  const health = await call('GET', '/api/health');
  assert.equal(health.json.apiVersion, 6);
  assert.equal(health.json.googleOAuth, 'configured');
});
test('purana record delete: 404 Hindi specific message', async () => {
  const r = await call('DELETE', '/api/notifications/purani-id', null, token);
  assert.equal(r.status, 404);
  assert.match(r.json.error, /Ye suchna nahi mili/);
});

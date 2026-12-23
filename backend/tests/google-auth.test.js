const { test, before, after } = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');
const db = require('../src/db');
const { seed } = require('../src/seed');
const googleAuth = require('../src/services/googleAuth');

let server, base;
async function call(method, path, body, tok) {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let json; try { json = JSON.parse(text); } catch { json = { text }; }
  return { status: r.status, json };
}
const CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
const goodPayload = (over = {}) => ({
  aud: CLIENT_ID, iss: 'https://accounts.google.com', sub: 'google-user-1',
  email: 'Google.Farmer@Example.in', email_verified: 'true', name: 'Google Farmer',
  exp: String(Math.floor(Date.now() / 1000) + 3600), ...over,
});

before(async () => {
  delete process.env.GOOGLE_CLIENT_ID;
  db.resetMemory(); await seed();
  server = app.listen(0); base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { googleAuth.setGoogleTokenVerifierForTest(null); delete process.env.GOOGLE_CLIENT_ID; server.close(); });

test('google default configured bina .env: galat token simple 401, 404/501 nahi', async () => {
  delete process.env.GOOGLE_CLIENT_ID;
  googleAuth.setGoogleTokenVerifierForTest(async () => { throw new Error('bad token'); });
  const r = await call('POST', '/api/auth/google', { credential: 'anything' });
  assert.equal(r.status, 401);
  assert.match(r.json.error, /Google login confirm nahi hua/);
  assert.match(r.json.error, /Email aur password se login karein/);
  const h = await call('GET', '/api/health'); assert.equal(h.json.googleOAuth, 'configured');
});

test('google configured (mock verify): new user created, login token works', async () => {
  process.env.GOOGLE_CLIENT_ID = CLIENT_ID;
  googleAuth.setGoogleTokenVerifierForTest(async (token, clientId) => {
    assert.equal(token, 'mock-credential'); assert.equal(clientId, CLIENT_ID);
    return goodPayload();
  });
  const r = await call('POST', '/api/auth/google', { credential: 'mock-credential' });
  assert.equal(r.status, 200);
  assert.equal(r.json.user.email, 'google.farmer@example.in');
  assert.equal(r.json.user.role, 'farmer');
  assert.equal(r.json.user.emailVerified, true);
  const me = await call('GET', '/api/auth/me', null, r.json.token);
  assert.equal(me.status, 200); assert.equal(me.json.user.email, 'google.farmer@example.in');
  const profile = await call('GET', '/api/profile', null, r.json.token);
  assert.equal(profile.json.profile.fullName, 'Google Farmer');
});

test('google configured (mock verify): same Google user logs in again, no duplicate', async () => {
  const r = await call('POST', '/api/auth/google', { idToken: 'mock-credential' });
  assert.equal(r.status, 200);
  const users = (await db.find('User')).filter(u => u.email === 'google.farmer@example.in');
  assert.equal(users.length, 1);
});

test('google configured: existing email-password account gets linked, password still works', async () => {
  const reg = await call('POST', '/api/auth/register', { name: 'Link Farmer', email: 'link@agrosetu.in', password: 'abc123' });
  assert.equal(reg.status, 201);
  googleAuth.setGoogleTokenVerifierForTest(async () => goodPayload({ sub: 'google-user-2', email: 'link@agrosetu.in', name: 'Link Farmer' }));
  const r = await call('POST', '/api/auth/google', { credential: 'mock-credential-2' });
  assert.equal(r.status, 200); assert.equal(r.json.user.id, reg.json.user.id);
  assert.equal(r.json.user.emailVerified, true);
  assert.equal((await call('POST', '/api/auth/login', { email: 'link@agrosetu.in', password: 'abc123' })).status, 200);
});

test('google configured: wrong audience / expired / unverified email rejected 401', async () => {
  for (const payload of [
    goodPayload({ aud: 'someone-else' }),
    goodPayload({ exp: String(Math.floor(Date.now() / 1000) - 60) }),
    goodPayload({ email_verified: 'false' }),
    goodPayload({ iss: 'https://evil.example' }),
  ]) {
    googleAuth.setGoogleTokenVerifierForTest(async () => payload);
    const r = await call('POST', '/api/auth/google', { credential: 'mock-bad' });
    assert.equal(r.status, 401, JSON.stringify(payload));
    assert.match(r.json.error, /Google login confirm nahi hua/);
  }
  googleAuth.setGoogleTokenVerifierForTest(async () => { throw new Error('google down'); });
  assert.equal((await call('POST', '/api/auth/google', { credential: 'mock-bad' })).status, 401);
  assert.equal((await call('POST', '/api/auth/google', {})).status, 400);
});

test('forgot/reset with spaces and capital email still works (normalised)', async () => {
  const reg = await call('POST', '/api/auth/register', { name: 'Space Farmer', email: 'space@agrosetu.in', password: 'old123' });
  assert.equal(reg.status, 201);
  const f = await call('POST', '/api/auth/forgot-password', { email: '  SPACE@AgroSetu.in ' });
  assert.ok(f.json.demoResetToken);
  const reset = await call('POST', '/api/auth/reset-password', { email: ' Space@agrosetu.in', token: ' ' + f.json.demoResetToken + ' ', password: 'new123', confirmPassword: 'new123' });
  assert.equal(reset.status, 200);
  assert.match(reset.json.message, /Password badal gaya/);
  assert.equal((await call('POST', '/api/auth/login', { email: 'space@agrosetu.in', password: 'old123' })).status, 401);
  assert.equal((await call('POST', '/api/auth/login', { email: ' SPACE@agrosetu.in ', password: 'new123' })).status, 200);
});

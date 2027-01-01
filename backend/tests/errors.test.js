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
  assert.equal(health.json.apiVersion, 30);
  assert.equal(health.json.googleOAuth, 'configured');
});
test('purana record delete: 404 Hindi specific message', async () => {
  const r = await call('DELETE', '/api/notifications/purani-id', null, token);
  assert.equal(r.status, 404);
  assert.match(r.json.error, /Ye suchna nahi mili/);
});
test('sarkari yojana proper: list, search, category filter, kaun/kaise/kagaz, official link', async () => {
  const all = await call('GET', '/api/schemes');
  assert.equal(all.status, 200); assert.ok(all.json.items.length >= 6);
  assert.ok(all.json.categories.length >= 5);
  for (const s of all.json.items) {
    assert.ok(s.id && s.category && s.categoryHi && s.summaryHi && s.whoCanApply && s.howToApply);
    assert.ok(Array.isArray(s.documents) && s.documents.length > 0);
    assert.ok(s.officialLink.startsWith('https://'));
  }
  assert.match(all.json.disclaimer, /guarantee|sarkar tay karegi/);
  const search = await call('GET', '/api/schemes?q=' + encodeURIComponent('bima'));
  assert.ok(search.json.items.some(x => x.id === 'pmfby'));
  const cat = await call('GET', '/api/schemes?category=' + encodeURIComponent('Loan & Credit'));
  assert.equal(cat.json.items.length, 1); assert.equal(cat.json.items[0].id, 'kcc');
  const none = await call('GET', '/api/schemes?q=xyz-nahi-hai');
  assert.equal(none.json.items.length, 0);
});

test('register flow: minimal success, duplicate 409, galat password 401, Google galat token 401, CORS 127', async () => {
  const reg = await call('POST', '/api/auth/register', { name: 'Register Test', email: 'regflow@agrosetu.in', password: 'abc123', confirmPassword: 'abc123' });
  assert.equal(reg.status, 201); assert.ok(reg.json.token);
  const dup = await call('POST', '/api/auth/register', { name: 'Register Test', email: 'REGFLOW@agrosetu.in', password: 'abc123' });
  assert.equal(dup.status, 409); assert.match(dup.json.error, /Login karo/);
  const wrong = await call('POST', '/api/auth/login', { email: 'regflow@agrosetu.in', password: 'galat123' });
  assert.equal(wrong.status, 401);
  const google = await call('POST', '/api/auth/google', { credential: 'galat-token' });
  assert.equal(google.status, 401); assert.match(google.json.error, /Google login confirm nahi hua/);
  const cors = await fetch(base + '/api/health', { headers: { Origin: 'http://127.0.0.1:5173' } });
  assert.equal(cors.headers.get('access-control-allow-origin'), 'http://127.0.0.1:5173');
});

test('full audit: error message simple Hindi, technical field naam nahi', async () => {
  const noCrop = await call('POST', '/api/recommendations/generate', {}, token);
  assert.equal(noCrop.status, 400); assert.match(noCrop.json.error, /Pehle fasal chunein/); assert.doesNotMatch(noCrop.json.error, /cropId/);
  const noLoc = await call('GET', '/api/weather', null, token);
  assert.equal(noLoc.status, 400); assert.match(noLoc.json.error, /Khet ki location/); assert.doesNotMatch(noLoc.json.error, /latitude|longitude|GPS/);
  const noSale = await call('POST', '/api/sales', {}, token);
  assert.equal(noSale.status, 400); assert.match(noSale.json.error, /Katai, kharidne wala/); assert.doesNotMatch(noSale.json.error, /harvestId/);
  const wrongLogin = await call('POST', '/api/auth/login', { email: 'farmer@agrosetu.in', password: 'galat123' });
  assert.equal(wrongLogin.status, 401); assert.match(wrongLogin.json.error, /Email ya password galat hai/);
});

test('expected error (409/404) par terminal me "fail" log nahi aata', async () => {
  const logs = [];
  const origWarn = console.warn;
  console.warn = (...a) => logs.push(a.join(' '));
  try {
    const dup = await call('POST', '/api/auth/register', { name: 'Dup', email: 'farmer@agrosetu.in', password: 'abc123' });
    assert.equal(dup.status, 409);
    const purana = await call('DELETE', '/api/notifications/purani-id', null, token);
    assert.equal(purana.status, 404);
    const galatRasta = await call('GET', '/api/ye-rasta-hai-hi-nahi', null, token);
    assert.equal(galatRasta.status, 404);
  } finally { console.warn = origWarn; }
  assert.ok(!logs.some((l) => /AgroSetu AI fail/.test(l)), 'expected error par fail log nahi aana chahiye: ' + logs.join(' | '));
});

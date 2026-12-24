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
  token = (await call('POST', '/api/auth/login', { email: 'farmer@agrosetu.in', password: 'farmer123' })).json.token;
});
after(() => server.close());

test('spray salah: sahi din spray karein, wajah aur sahi samay', () => {
  const a = logic.sprayAdvice(logic.DEMO_SPRAY_SCENARIOS['sahi-din'], { hourIST: 7 });
  assert.equal(a.canSpray, true); assert.match(a.title, /spray kar sakte hain/);
  assert.ok(a.reasons.length >= 3); assert.match(a.bestTime, /subah/);
  assert.ok(a.safety.some(s => /Mask/.test(s))); assert.ok(a.safety.some(s => /label/.test(s)));
  assert.match(a.note, /exact matra yaha nahi/);
});
test('spray salah: baarish aur tez hawa me ruk jayein', () => {
  const rain = logic.sprayAdvice(logic.DEMO_SPRAY_SCENARIOS['baarish']);
  assert.equal(rain.canSpray, false); assert.match(rain.title, /ruk jayein/);
  assert.ok(rain.reasons.some(r => /baarish/i.test(r)));
  const wind = logic.sprayAdvice(logic.DEMO_SPRAY_SCENARIOS['tez-hawa']);
  assert.equal(wind.canSpray, false); assert.ok(wind.reasons.some(r => /Hawa tez/.test(r)));
  const hot = logic.sprayAdvice({ temperature: 38, humidity: 50, windSpeed: 5, rainfall: 0, forecastRain: 0 });
  assert.equal(hot.canSpray, false);
});
test('spray API: login ke bina band, demo scenario aur bina location demo labelled', async () => {
  const noAuth = await call('GET', '/api/spray-advice'); assert.equal(noAuth.status, 401);
  const demo = await call('POST', '/api/spray-advice/check', { scenario: 'baarish' }, token);
  assert.equal(demo.status, 200); assert.equal(demo.json.advice.canSpray, false); assert.equal(demo.json.advice.isDemo, true);
  const manual = await call('POST', '/api/spray-advice/check', { temperature: 27, humidity: 60, windSpeed: 5, rainfall: 0, forecastRain: 0, hourIST: 17 }, token);
  assert.equal(manual.json.advice.canSpray, true); assert.match(manual.json.advice.bestTime, /shaam/);
  const main = await call('GET', '/api/spray-advice', null, token);
  assert.equal(main.status, 200); assert.ok(main.json.advice.title);
  assert.ok(main.json.live === true || main.json.advice.isDemo === true);
});

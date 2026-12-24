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
  assert.equal(main.status, 200);
  // Asli mausam mile to LIVE advice, na mile to manmani/demo tapman apne aap nahi.
  if (main.json.live) { assert.ok(main.json.advice.title); assert.equal(main.json.advice.isDemo, false); }
  else { assert.equal(main.json.advice, null); assert.equal(main.json.weatherUnavailable, true); assert.match(main.json.message, /manmani tapman nahi/); }
});

test('temperature proper: min/max, baarish chance, LIVE/DEMO sach, bina location demo apne aap nahi', async () => {
  const demo = await call('POST', '/api/spray-advice/check', { scenario: 'sahi-din' }, token);
  assert.equal(demo.json.advice.weather.temperature, 27);
  assert.equal(demo.json.advice.weather.minTemp, 18);
  assert.equal(demo.json.advice.weather.maxTemp, 29);
  assert.equal(demo.json.advice.weather.rainChance, 10);
  assert.equal(demo.json.advice.isDemo, true);
  assert.match(demo.json.advice.source, /DEMO/);
  // Naya user, koi khet/location nahi: manmani tapman nahi, location dalne ko bolo
  const reg = await call('POST', '/api/auth/register', { name: 'No Location Farmer', email: 'noloc-' + Date.now() + '@test.in', password: 'test1234' });
  assert.ok(reg.json.token);
  const main = await call('GET', '/api/spray-advice', null, reg.json.token);
  assert.equal(main.status, 200);
  assert.equal(main.json.advice, null);
  assert.equal(main.json.needsLocation, true);
  assert.match(main.json.message, /location dalo/);
  assert.match(main.json.message, /Manmani tapman nahi/);
});

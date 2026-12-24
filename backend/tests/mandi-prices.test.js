const { test, before, after } = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');
const db = require('../src/db');
const { seed } = require('../src/seed');
const mandiPrices = require('../src/services/mandiPrices');
let server, base, token;
async function call(path, tok) {
  const r = await fetch(base + path, { headers: tok ? { Authorization: 'Bearer ' + tok } : {} });
  return { status: r.status, json: await r.json().catch(() => ({})) };
}
before(async () => {
  delete process.env.DATA_GOV_IN_API_KEY;
  db.resetMemory(); await seed(); server = app.listen(0); base = `http://127.0.0.1:${server.address().port}`;
  const r = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'farmer@agrosetu.in', password: 'farmer123' }) });
  token = (await r.json()).token;
});
after(() => server.close());

test('district dalne par gehu dhan chawal ka DEMO bhav saaf label ke saath', async () => {
  const r = await call('/api/mandi?state=Uttar%20Pradesh&district=Bhadohi', token);
  assert.equal(r.status, 200);
  assert.equal(r.json.mode, 'demo'); // key nahi hai to live jhooth nahi bolna
  assert.ok(r.json.disclaimer.includes('DEMO'));
  const crops = r.json.items.map(x => x.cropHi);
  for (const c of ['Gehu', 'Dhan', 'Chawal', 'Sarso']) assert.ok(crops.includes(c), c);
  assert.ok(r.json.items.every(x => x.district === 'Bhadohi' && x.isDemo === true && x.price > 0 && x.minPrice < x.price && x.maxPrice > x.price));
});

test('dusra district alag bhav, bina key live null', async () => {
  const a = mandiPrices.demoDistrictPrices('Uttar Pradesh', 'Bhadohi');
  const b = mandiPrices.demoDistrictPrices('Uttar Pradesh', 'Lucknow');
  assert.notDeepEqual(a.map(x => x.price), b.map(x => x.price));
  assert.equal(await mandiPrices.liveDistrictPrices('Uttar Pradesh', 'Bhadohi'), null);
  const r = await call('/api/mandi?state=Uttar%20Pradesh&district=Lucknow&crop=Gehu', token);
  assert.equal(r.json.items.length, 1);
  assert.equal(r.json.items[0].crop, 'Wheat');
});

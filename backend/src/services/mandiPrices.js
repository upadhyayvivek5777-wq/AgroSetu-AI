// Mandi bhav: district dalne par us jile ka fasal bhav.
//
// SACH WALI BAAT: Asli bhav ka official source Agmarknet hai, jo
// data.gov.in par milta hai, lekin us API ke liye free API key chahiye
// (bina key "Authorization field missing" aata hai — check kiya gaya).
// Isliye:
//  - Agar backend/.env me DATA_GOV_IN_API_KEY hai -> asli LIVE bhav
//    Agmarknet (data.gov.in) se aayega, mode: 'live'.
//  - Key nahi hai ya API jawab nahi de -> district-wise DEMO bhav,
//    mode: 'demo', har card par DEMO saaf likha. Jhootha live kabhi nahi.

const CROPS = [
  { crop: 'Wheat', cropHi: 'Gehu', base: 2425 },
  { crop: 'Paddy', cropHi: 'Dhan', base: 2369 },
  { crop: 'Rice', cropHi: 'Chawal', base: 3600 },
  { crop: 'Maize', cropHi: 'Makka', base: 2225 },
  { crop: 'Mustard', cropHi: 'Sarso', base: 5950 },
  { crop: 'Gram', cropHi: 'Chana', base: 5650 },
  { crop: 'Potato', cropHi: 'Aloo', base: 1400 },
  { crop: 'Onion', cropHi: 'Pyaaz', base: 1800 },
  { crop: 'Tomato', cropHi: 'Tamatar', base: 1600 },
  { crop: 'Soyabean', cropHi: 'Soyabean', base: 4892 },
];

function hashCode(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

function todayIST() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

// District-wise DEMO bhav: har jile ka bhav thoda alag dikhega (hash se
// -6%..+6%), lekin ye DEMO hai, asli bhav nahi.
function demoDistrictPrices(state, district) {
  return CROPS.map((c) => {
    const pct = ((hashCode(`${state}|${district}|${c.crop}`) % 13) - 6) / 100;
    const modal = Math.round((c.base * (1 + pct)) / 5) * 5;
    return {
      id: `demo-${district}-${c.crop}`.toLowerCase().replace(/\s+/g, '-'),
      name: `${district} Mandi (DEMO)`,
      district, state,
      crop: c.crop, cropHi: c.cropHi,
      price: modal,
      minPrice: Math.round(modal * 0.94),
      maxPrice: Math.round(modal * 1.06),
      priceUnit: '₹/quintal',
      priceDate: todayIST(),
      isDemo: true,
      source: 'DEMO bhav — asli bhav nahi',
    };
  });
}

const HINDI = Object.fromEntries(CROPS.map(c => [c.crop.toLowerCase(), c.cropHi]));

// Asli LIVE bhav Agmarknet / data.gov.in se. Key na ho ya galti ho to null.
async function liveDistrictPrices(state, district, fetchImpl = fetch) {
  const key = process.env.DATA_GOV_IN_API_KEY;
  if (!key) return null;
  const url = new URL('https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070');
  url.searchParams.set('api-key', key);
  url.searchParams.set('format', 'json');
  url.searchParams.set('limit', '100');
  if (state) url.searchParams.set('filters[state]', state);
  if (district) url.searchParams.set('filters[district]', district);
  try {
    const r = await fetchImpl(url, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return null;
    const data = await r.json();
    const records = Array.isArray(data.records) ? data.records : [];
    if (!records.length) return null;
    return records.map((x, i) => ({
      id: `live-${i}-${x.market || ''}-${x.commodity || ''}`.toLowerCase().replace(/\s+/g, '-'),
      name: x.market || `${district} Mandi`,
      district: x.district || district,
      state: x.state || state,
      crop: x.commodity || '',
      cropHi: HINDI[String(x.commodity || '').toLowerCase()] || x.commodity || '',
      price: Number(x.modal_price) || 0,
      minPrice: Number(x.min_price) || 0,
      maxPrice: Number(x.max_price) || 0,
      priceUnit: '₹/quintal',
      priceDate: x.arrival_date || '',
      isDemo: false,
      source: 'Agmarknet (data.gov.in) — sarkari bhav',
    })).filter(x => x.price > 0);
  } catch { return null; }
}

module.exports = { CROPS, demoDistrictPrices, liveDistrictPrices };

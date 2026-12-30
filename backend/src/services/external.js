// External integrations. Weather = Open-Meteo (genuine free API, no key).
// Gemini = backend-only, only when GEMINI_API_KEY is set.
async function fetchWeather(lat, lon, fetchImpl = fetch) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max&timezone=Asia%2FKolkata&forecast_days=5`;
  const res = await fetchImpl(url);
  if (!res.ok) throw new Error(`Weather provider returned ${res.status}`);
  const j = await res.json();
  // Manmani tapman kabhi nahi: asli number na mile to error, page par saaf message.
  if (!j.current || !Number.isFinite(Number(j.current.temperature_2m))) throw new Error('Weather provider response missing current temperature');
  const forecast = (j.daily?.time || []).map((d, i) => ({ date: d, maxTemp: j.daily.temperature_2m_max?.[i] ?? null, minTemp: j.daily.temperature_2m_min?.[i] ?? null, rainfall: j.daily.precipitation_sum?.[i] ?? null, rainChance: j.daily.precipitation_probability_max?.[i] ?? null }));
  const today = forecast[0] || {};
  return {
    temperature: Number(j.current.temperature_2m),
    apparentTemperature: Number.isFinite(Number(j.current.apparent_temperature)) ? Number(j.current.apparent_temperature) : null,
    humidity: j.current.relative_humidity_2m,
    rainfall: j.current.precipitation, windSpeed: j.current.wind_speed_10m,
    minTemp: today.minTemp ?? null, maxTemp: today.maxTemp ?? null,
    rainChance: today.rainChance ?? null, forecastRain: today.rainfall ?? null,
    forecast, isDemo: false, live: true,
    source: 'Open-Meteo LIVE mausam', fetchedAt: new Date().toISOString(),
  };
}
// Placeholder / galat key ko asli key mat samjho — warna chat Gemini par
// atak kar "kaam nahi kar raha" lagta hai. Aisi haalat me DEMO jawab chalega.
function geminiKey() {
  const k = String(process.env.GEMINI_API_KEY || '').trim();
  if (!k || k.length < 10) return '';
  if (/^(your|xxx|change|example|placeholder|test-key|demo)/i.test(k)) return '';
  if (/[<>{}]/.test(k)) return '';
  return k;
}
const aiMode = () => (geminiKey() ? 'gemini' : 'demo');
// Injectable client factory so tests can MOCK Gemini (live Gemini is only
// used when a real GEMINI_API_KEY is set in backend/.env — never frontend).
let clientFactoryForTest = null;
function setGeminiClientFactoryForTest(fn) { clientFactoryForTest = fn; }
async function geminiClient() {
  if (clientFactoryForTest) return clientFactoryForTest();
  const { GoogleGenAI } = await import('@google/genai');
  return new GoogleGenAI({ apiKey: geminiKey() });
}
const geminiModel = () => process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const GEMINI_TIMEOUT_MS = () => Math.max(1000, Number(process.env.GEMINI_TIMEOUT_MS || 15000));
// Gemini jawab na de to chat hamesha ke liye atakna nahi chahiye:
// timeout par error milega aur upar DEMO fallback jawab chal jayega.
function withTimeout(promise, ms = GEMINI_TIMEOUT_MS()) {
  let timer;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Gemini timeout')), ms); });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
async function geminiText(prompt) {
  const ai = await geminiClient();
  const r = await withTimeout(ai.models.generateContent({ model: geminiModel(), contents: prompt }));
  if (!r || !r.text || !String(r.text).trim()) throw new Error('Gemini returned empty response');
  return String(r.text).trim();
}
async function geminiImageAnalysis({ crop, observation, imageDataUrl }) {
  const ai = await geminiClient();
  const parts = [{ text: `You are an agriculture assistant. Crop: ${crop?.cropName || 'unknown'}, stage: ${crop?.stage || 'unknown'}. Farmer observation: ${observation || 'none'}. Describe visible observations, possible issues with uncertainty, next inspection steps and general care. Never guarantee diagnosis. Never give chemical dosage. Reply in simple Hindi+English mix.` }];
  if (imageDataUrl && imageDataUrl.startsWith('data:')) {
    const [meta, b64] = imageDataUrl.split(',');
    parts.push({ inlineData: { mimeType: meta.slice(5).split(';')[0] || 'image/jpeg', data: b64 } });
  }
  const r = await withTimeout(ai.models.generateContent({ model: geminiModel(), contents: parts }));
  if (!r || !r.text) throw new Error('Gemini returned empty response');
  return { mode: 'gemini', isDemo: false, observations: [r.text], possibleIssues: ['See AI text above — uncertain, expert confirmation recommended.'], confidence: 'AI estimate (not guaranteed)', nextInspection: 'Confirm with local agriculture officer/KVK.', suggestions: ['Do not spray chemical only on AI result.'], limitations: 'AI advisory only. No guaranteed diagnosis, no chemical dosage.' };
}
module.exports = { fetchWeather, aiMode, geminiKey, geminiText, geminiImageAnalysis, geminiModel, setGeminiClientFactoryForTest, withTimeout };

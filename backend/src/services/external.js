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
const aiMode = () => (process.env.GEMINI_API_KEY ? 'gemini' : 'demo');
// Injectable client factory so tests can MOCK Gemini (live Gemini is only
// used when a real GEMINI_API_KEY is set in backend/.env — never frontend).
let clientFactoryForTest = null;
function setGeminiClientFactoryForTest(fn) { clientFactoryForTest = fn; }
async function geminiClient() {
  if (clientFactoryForTest) return clientFactoryForTest();
  const { GoogleGenAI } = await import('@google/genai');
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}
const geminiModel = () => process.env.GEMINI_MODEL || 'gemini-2.5-flash';
async function geminiText(prompt) {
  const ai = await geminiClient();
  const r = await ai.models.generateContent({ model: geminiModel(), contents: prompt });
  if (!r || !r.text) throw new Error('Gemini returned empty response');
  return r.text;
}
async function geminiImageAnalysis({ crop, observation, imageDataUrl }) {
  const ai = await geminiClient();
  const parts = [{ text: `You are an agriculture assistant. Crop: ${crop?.cropName || 'unknown'}, stage: ${crop?.stage || 'unknown'}. Farmer observation: ${observation || 'none'}. Describe visible observations, possible issues with uncertainty, next inspection steps and general care. Never guarantee diagnosis. Never give chemical dosage. Reply in simple Hindi+English mix.` }];
  if (imageDataUrl && imageDataUrl.startsWith('data:')) {
    const [meta, b64] = imageDataUrl.split(',');
    parts.push({ inlineData: { mimeType: meta.slice(5).split(';')[0] || 'image/jpeg', data: b64 } });
  }
  const r = await ai.models.generateContent({ model: geminiModel(), contents: parts });
  if (!r || !r.text) throw new Error('Gemini returned empty response');
  return { mode: 'gemini', isDemo: false, observations: [r.text], possibleIssues: ['See AI text above — uncertain, expert confirmation recommended.'], confidence: 'AI estimate (not guaranteed)', nextInspection: 'Confirm with local agriculture officer/KVK.', suggestions: ['Do not spray chemical only on AI result.'], limitations: 'AI advisory only. No guaranteed diagnosis, no chemical dosage.' };
}
module.exports = { fetchWeather, aiMode, geminiText, geminiImageAnalysis, geminiModel, setGeminiClientFactoryForTest };

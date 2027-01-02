// Pure business logic — unit tested directly.
function grossValue(quantity, rate) { return round2(Number(quantity) * Number(rate)); }
function netReturn(gross, expenses, deductions) { return round2(Number(gross) - Number(expenses || 0) - Number(deductions || 0)); }
function round2(n) { return Math.round((Number(n) + Number.EPSILON) * 100) / 100; }
function remainingQty(harvestQty, sales) {
  const sold = (sales || []).reduce((s, x) => s + Number(x.quantity || 0), 0);
  return round2(Number(harvestQty) - sold);
}
function validateSoil(b) {
  const errors = [];
  const range = (k, min, max, label) => {
    if (b[k] !== undefined && b[k] !== null && b[k] !== '') {
      const v = Number(b[k]);
      if (!Number.isFinite(v) || v < min || v > max) errors.push(`${label} must be between ${min} and ${max}`);
    }
  };
  range('ph', 0, 14, 'Soil pH'); range('moisture', 0, 100, 'Soil moisture %');
  range('nitrogen', 0, 10000, 'Nitrogen'); range('phosphorus', 0, 10000, 'Phosphorus');
  range('potassium', 0, 10000, 'Potassium'); range('temperature', -10, 60, 'Soil temperature °C');
  if (['ph','moisture','nitrogen','phosphorus','potassium','temperature'].every(k => b[k] === undefined || b[k] === '')) errors.push('Mitti ki kam se kam ek jankari bharein. / Enter at least one soil value.');
  return errors;
}
function generateRecommendations({ crop, soil, weather }) {
  const recs = []; const stage = (crop && crop.stage) || 'vegetative';
  const add = (category, title, explanation, reason, priority) => recs.push({ category, title, explanation, reason, priority, status: 'pending' });
  if (soil) {
    if (soil.moisture != null && Number(soil.moisture) < 25) add('irrigation', 'Soil moisture is low — check irrigation', 'Moisture reading is below 25%. Check field moisture by hand before irrigating; irrigate in morning/evening if dry.', `Latest soil moisture ${soil.moisture}%`, 'high');
    if (soil.moisture != null && Number(soil.moisture) > 75) add('irrigation', 'Soil is very wet — avoid extra irrigation', 'Moisture above 75% can harm roots. Ensure drainage and wait before next irrigation.', `Latest soil moisture ${soil.moisture}%`, 'medium');
    if (soil.ph != null && Number(soil.ph) < 5.5) add('soil', 'Soil is acidic', 'pH below 5.5. Discuss lime/organic matter with local agriculture officer based on soil test report. No exact dose is given here.', `Soil pH ${soil.ph}`, 'high');
    if (soil.ph != null && Number(soil.ph) > 8) add('soil', 'Soil is alkaline', 'pH above 8. Add organic matter and discuss gypsum only after soil-test based advice from local expert.', `Soil pH ${soil.ph}`, 'medium');
    if (soil.nitrogen != null && Number(soil.nitrogen) < 140) add('nutrient', 'Nitrogen appears low', 'Nitrogen reading is low. Plan nutrient application as per soil health card / local recommendation; exact dosage needs expert confirmation.', `Nitrogen ${soil.nitrogen} kg/ha (as entered)`, 'medium');
  } else {
    add('soil', 'Add a soil reading', 'No soil reading found for this crop. Add pH, moisture and NPK from soil health card or manual test for better advice.', 'No soil data available', 'medium');
  }
  if (weather && weather.rainfall != null && Number(weather.rainfall) > 10) add('weather', 'Rain expected — weather precaution', 'Forecast rainfall is high. Delay spraying/fertilizer, clear drainage channels and protect harvested produce.', `Forecast rainfall ${weather.rainfall} mm (Open-Meteo)`, 'high');
  if (weather && weather.temperature != null && Number(weather.temperature) >= 38) add('weather', 'High temperature precaution', 'Very hot conditions expected. Irrigate in cooler hours and monitor crop stress.', `Temperature ${weather.temperature}°C (Open-Meteo)`, 'medium');
  if (stage === 'sowing' || stage === 'germination') add('crop-care', 'Early stage monitoring', 'Check germination gaps and keep soil evenly moist, not waterlogged.', `Crop stage: ${stage}`, 'medium');
  if (stage === 'flowering') add('crop-care', 'Flowering stage care', 'Avoid water stress during flowering; monitor for pests on underside of leaves.', `Crop stage: ${stage}`, 'high');
  if (stage === 'maturity' || stage === 'harvest-ready') add('crop-care', 'Prepare for harvest', 'Check grain/produce maturity, arrange labour, bags and transport, and plan mandi sale record.', `Crop stage: ${stage}`, 'high');
  if (!recs.length) add('crop-care', 'Continue regular monitoring', 'No risk signal from available soil/weather data. Upload a crop photo weekly and record observations.', 'Available data within normal range', 'low');
  return recs;
}
function demoDiagnosis({ crop, observation }) {
  const obs = String(observation || '').toLowerCase();
  const signs = [];
  if (obs.includes('yellow')) signs.push('Yellowing mentioned — possible nutrient/water stress indicator, not a confirmed disease.');
  if (obs.includes('spot')) signs.push('Spots mentioned — possible fungal/bacterial indicator, needs close inspection.');
  if (obs.includes('insect') || obs.includes('pest') || obs.includes('keeda')) signs.push('Pest presence mentioned — inspect underside of leaves and count affected plants.');
  if (!signs.length) signs.push('No specific symptom described. A clear close-up photo of affected leaf (top and underside) is needed.');
  return {
    mode: 'demo', isDemo: true,
    observations: signs,
    possibleIssues: ['Uncertain — demo analysis cannot confirm disease from photo without live AI/expert review.'],
    confidence: 'low (demo mode)',
    nextInspection: 'Take clear photos in daylight: whole plant, affected leaf top, leaf underside. Note how many plants are affected and since when.',
    suggestions: ['Do not spray chemical only on this demo result.', 'Remove severely affected leaves only if local expert advises.', 'Show photo to nearest agriculture officer / KVK expert for confirmation.'],
    limitations: 'DEMO MODE: Ye demo jaanch hai, asli AI jaanch nahi. Bimari pakki nahi hai aur dawa ki matra nahi di gayi hai. Expert se confirm karein. / Demo check only, not a confirmed diagnosis.',
    cropName: crop ? crop.cropName : null,
  };
}
function demoChat(message, context) {
  // Roman Hindi + Devanagari Hindi dono samjho. Voice input (hi-IN) aksar
  // Devanagari me aata hai; pehle aise sawal generic jawab par atak jate the.
  const m = String(message || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const cropLine = context && context.crop ? `Aapki fasal: ${context.crop.cropName} (${context.crop.stage || 'stage nahi diya'}). ` : '';
  const has = (...words) => words.some(w => m.includes(w));
  let answer;
  if (has('sinchai','sinchaai','paani','pani','irrigat','water','सिंचाई','पानी')) answer = 'Sinchai mitti ki nami dekh kar karein. 4-6 inch gehrai par mitti haath se check karein; sookhi ho aur baarish ka andaz na ho to subah ya shaam paani dein. Mitti wale page par nami bhar dein, fir salah aur sahi hogi.';
  else if (has('spray','dawa chhid','chhidkav','chhidkaav','स्प्रे','छिड़काव','दवा छिड़')) answer = 'Spray se pehle mausam dekhein: baarish, tez hawa ya dopahar ki tez garmi ho to ruk jayein. AgroSetu me "Aaj Spray Karein?" page kholein, waha saaf jawab milega. Dawa ki matra packet ke label par wali hi dein, yaha exact dose nahi diya jata.';
  else if (has('baarish','barish','rain','mausam','weather','tapman','temperature','बारिश','मौसम','तापमान')) answer = 'Mausam wale page par aapke khet ka asli LIVE mausam dikhta hai. Baarish zyada dikhe to spray aur khad rok dein, paani nikalne ka rasta saaf rakhein. Manmani tapman hum nahi dikhate.';
  else if (has('beemari','bimari','disease','pest','keeda','keede','keeda','yellow','peela','peele','peeli','patti','patta','patte','daag','spot','बीमारी','कीड़ा','कीड़े','पीला','पीले','पीली','पत्ती','पत्ते','दाग','धब्बा')) answer = 'Patte peele ya daag ho to pehle photo jaanch karein: AI Photo Jaanch page par saaf photo aur jo dikha wo likhein. Result me pakki bimari ka dawa nahi hota, isliye spray se pehle najdeeki agriculture expert ko photo dikha kar confirm karein.';
  else if (has('mandi','bhav','price','bech','rate','मंडी','भाव','बेच')) answer = 'Mandi page par jile ke bhav DEMO saaf likhe hote hain, asli bhav nahi. Asli bikri par khariddar, wazan aur rate Katai-Bikri page par bhar dein, fir hisaab aur PDF report sahi banegi. Wazan ke liye Wazan Hisaab page hai.';
  else if (has('khad','khaad','fertilizer','npk','urea','dap','potash','खाद','उर्वरक','यूरिया','डीएपी','पोटाश')) answer = 'Khad soil health card aur mitti ki jaanch se tay karein. Mitti page par pH aur NPK bhar dein, fir khad ki kami saaf dikhegi. Exact matra yaha nahi di jati, local expert se confirm karke hi dein.';
  else if (has('beej','buwai','buwaai','sowing','seed','बीज','बुवाई','बोआई')) answer = 'Buwai se pehle beej ki quality, khet ki nami aur mausam check karein. Fasal page par buwai ki date bhar dein, fir Fasal Calendar din gin kar katai tak yaad dilayega.';
  else if (has('katai','harvest','bori','wazan','quintal','कटाई','बोरी','वजन','क्विंटल')) answer = 'Katai ke baad wazan Wazan Hisaab page par bori-bori likh dein, total kg, quintal aur paisa apne aap niklega aur save rahega. Fir Katai-Bikri page par bikri bhar dein.';
  else if (has('yojana','scheme','pm-kisan','pm kisan','bima','loan','kisan credit','योजना','पीएम किसान','बीमा','ऋण','कर्ज')) answer = 'Sarkari Yojana page par PM-KISAN, Fasal Bima, Soil Health Card, Kisan Credit Card jaisi yojana, kaun apply kar sakta hai aur kaun se kagaz lagege, sab likha hai. App apply nahi karta, final faisla sarkar ka hota hai.';
  else if (has('mitti','soil','मिट्टी') || /(^|\s)ph(\s|$|\?)/.test(m)) answer = 'Mitti ki jaanch soil health card se bhar dein: pH, nami aur NPK. Mitti-Mausam page par ye save rahega aur khad-paani ki salah usi se behtar hogi.';
  else if (has('data','save','download','record','डेटा','सेव','डाउनलोड')) answer = 'Aapka data yahi save rehta hai. Profile page par "Mera saara data download karein" button hai, usse khet, fasal, hisaab aur chat ek file me apne paas save kar sakte hain.';
  else if (has('namaste','hello','नमस्ते') || /(^|\s)hi(\s|$|!)/.test(m)) answer = 'Namaste! Kheti ki koi bhi baat poochhein: sinchai, khad, bimari, mausam, mandi hisaab ya sarkari yojana. Hindi ya English, jaise man kare likhein.';
  else answer = 'Samajh gaya. Thoda aur saaf likhein to jawab sahi hoga, jaise: "sinchai kab karu?", "patte peele ho rahe hain", "mandi hisaab kaise hoga?" ya "kaun si yojana hai?" Kheti, mausam, khad, bimari, wazan, mandi aur yojana par kuch bhi poochh sakte hain.';
  return { mode: 'demo', isDemo: true, answer: cropLine + answer, limitations: 'DEMO MODE: Ye demo jawab hai. Aam salah hai, expert ki salah ki jagah nahi legi. / Demo answer, general guidance only.' };
}
module.exports = { grossValue, netReturn, round2, remainingQty, validateSoil, generateRecommendations, demoDiagnosis, demoChat };
// --- Upgrade: password + report helpers (unit tested) ---
function validatePassword(pw) {
  const p = String(pw || '');
  if (p.length < 6) return 'Password must be at least 6 characters / Password kam se kam 6 character ka ho';
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) return 'Password must contain letters and numbers / Password me akshar aur number dono hon';
  return null;
}
function passwordStrength(pw) {
  const p = String(pw || ''); let score = 0;
  if (p.length >= 6) score++; if (p.length >= 10) score++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) score++;
  if (/\d/.test(p)) score++; if (/[^A-Za-z0-9]/.test(p)) score++;
  return { score, label: ['very weak','weak','fair','good','strong','very strong'][score] };
}
module.exports.validatePassword = validatePassword;
module.exports.passwordStrength = passwordStrength;
// Nutrient kami (deficiency) indication from soil NPK — general guidance only,
// NO exact chemical/urea dosage. Thresholds are indicative (kg/ha as entered).
function nutrientDeficiency(soil) {
  const out = [];
  if (!soil) return [{ nutrient: 'Soil data', level: 'unknown', message: 'Soil reading nahi hai. pH/NPK add karein to khad ki kami sahi pata chalegi. / No soil reading — add NPK for deficiency indication.' }];
  const check = (key, name, hindi, low, medium, guidance) => {
    if (soil[key] === undefined || soil[key] === null || soil[key] === '') { out.push({ nutrient: name, level: 'unknown', value: null, message: `${name} (${hindi}) ka value nahi diya gaya.` }); return; }
    const v = Number(soil[key]);
    const level = v < low ? 'low' : v < medium ? 'medium' : 'sufficient';
    out.push({ nutrient: name, level, value: v, unit: 'kg/ha (as entered)', message: level === 'low' ? `${name} (${hindi}) KAM hai (${v}). ${guidance}` : level === 'medium' ? `${name} (${hindi}) madhyam hai (${v}). ${guidance}` : `${name} (${hindi}) paryapt lagta hai (${v}). Extra khad ki zarurat nahi lagti, soil health card se confirm karein.` });
  };
  check('nitrogen', 'Nitrogen (Urea)', 'नाइट्रोजन/यूरिया', 140, 280, 'Urea/nitrogen ki kami ho sakti hai — patte peele pad sakte hain. Khad ki sahi matra soil health card aur local expert se confirm karke hi dein, yaha exact dose nahi diya gaya hai.');
  check('phosphorus', 'Phosphorus (DAP/SSP)', 'फॉस्फोरस', 10, 25, 'Phosphorus kam hai — jad aur phool par asar pad sakta hai. DAP/SSP ki matra expert se confirm karein.');
  check('potassium', 'Potassium (MOP)', 'पोटाश', 110, 280, 'Potassium kam hai — dana bharne aur bimari se ladne ki taqat kam ho sakti hai. MOP ki matra expert se confirm karein.');
  if (soil.ph !== undefined && soil.ph !== null && soil.ph !== '') {
    const ph = Number(soil.ph);
    out.push({ nutrient: 'Soil pH', level: ph < 5.5 ? 'low' : ph > 8 ? 'high' : 'sufficient', value: ph, unit: 'pH', message: ph < 5.5 ? `Mitti tezabi hai (pH ${ph}). Chuna/organic matter par expert se salah lein.` : ph > 8 ? `Mitti kshariya hai (pH ${ph}). Organic matter badhayein, gypsum expert salah se.` : `Mitti ka pH sahi hai (${ph}).` });
  }
  if (soil.moisture !== undefined && soil.moisture !== null && soil.moisture !== '') {
    const m = Number(soil.moisture);
    out.push({ nutrient: 'Soil Moisture', level: m < 25 ? 'low' : m > 75 ? 'high' : 'sufficient', value: m, unit: '%', message: m < 25 ? `Mitti me nami kam hai (${m}%). Sinchai check karein.` : m > 75 ? `Mitti bahut geeli hai (${m}%). Nikasi check karein.` : `Nami sahi hai (${m}%).` });
  }
  return out;
}
module.exports.nutrientDeficiency = nutrientDeficiency;

// --- Wazan Hisaab: bori-bori wazan -> total kg / quintal / paisa ---
// Weights kg me hote hain (jaise 74.600). Gram tak sahi jod ke liye
// har wazan ko gram me badal kar jodte hain, float galti nahi hoti.
function parseWeights(input) {
  let list = [];
  if (Array.isArray(input)) list = input;
  else if (typeof input === 'string') list = input.split(/[\s,;]+/).filter(Boolean);
  else if (input !== undefined && input !== null && input !== '') list = [input];
  return list.map(x => Number(String(x).trim()));
}
function wazanHisaab(input, ratePerQuintal) {
  const weights = parseWeights(input);
  if (!weights.length) return { error: 'Kam se kam ek wazan likhein / Enter at least one weight' };
  if (weights.length > 500) return { error: 'Ek baar me 500 se zyada bori nahi / Maximum 500 bags at a time' };
  for (const w of weights) {
    if (!Number.isFinite(w) || w <= 0) return { error: 'Har wazan 0 se bada number ho / Every weight must be a number above 0' };
    if (w > 10000) return { error: 'Ek bori ka wazan bahut zyada likha hai, check karein / One bag weight looks too high' };
  }
  const rate = Number(ratePerQuintal);
  if (ratePerQuintal !== undefined && ratePerQuintal !== null && ratePerQuintal !== '' && (!Number.isFinite(rate) || rate < 0)) {
    return { error: 'Rate sahi number likhein / Enter a valid rate' };
  }
  const totalGrams = weights.reduce((s, w) => s + Math.round(w * 1000), 0);
  const totalKg = totalGrams / 1000;
  const totalQuintal = Math.round((totalKg / 100) * 1000) / 1000;
  const quintalPart = Math.floor(totalKg / 100);
  const kgPart = Math.round((totalKg - quintalPart * 100) * 1000) / 1000;
  const hasRate = Number.isFinite(rate) && rate > 0;
  return {
    weights: weights.map(w => Math.round(w * 1000) / 1000),
    bagCount: weights.length,
    totalKg, totalQuintal, quintalPart, kgPart,
    ratePerQuintal: hasRate ? rate : null,
    totalMoney: hasRate ? round2(totalQuintal * rate) : null,
  };
}

// --- Fasal Calendar: buwai date se din, stage aur katai countdown ---
const CROP_STAGES = ['sowing', 'germination', 'vegetative', 'flowering', 'fruiting', 'maturity', 'harvest-ready'];
const STAGE_HINDI = { sowing: 'Buwai', germination: 'Ankur', vegetative: 'Badhat', flowering: 'Phool', fruiting: 'Dana/Phal bharna', maturity: 'Pakna', 'harvest-ready': 'Katai taiyaar' };
function dayDiff(fromDate, toDate) {
  const a = new Date(String(fromDate).slice(0, 10) + 'T00:00:00Z');
  const b = new Date(String(toDate).slice(0, 10) + 'T00:00:00Z');
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null;
  return Math.round((b - a) / 86400000);
}
function cropCalendar(crop, today) {
  const todayStr = (today ? String(today) : new Date().toISOString()).slice(0, 10);
  const stage = CROP_STAGES.includes(crop.stage) ? crop.stage : 'sowing';
  const stageIndex = CROP_STAGES.indexOf(stage);
  const nextStage = stageIndex < CROP_STAGES.length - 1 ? CROP_STAGES[stageIndex + 1] : null;
  const daysCompleted = crop.sowingDate ? dayDiff(crop.sowingDate, todayStr) : null;
  const daysToHarvest = crop.expectedHarvestDate ? dayDiff(todayStr, crop.expectedHarvestDate) : null;
  const totalDays = (crop.sowingDate && crop.expectedHarvestDate) ? dayDiff(crop.sowingDate, crop.expectedHarvestDate) : null;
  let progressPercent = null;
  if (totalDays && totalDays > 0 && daysCompleted !== null) progressPercent = Math.min(100, Math.max(0, Math.round(daysCompleted / totalDays * 100)));
  let reminder;
  if (daysCompleted === null) reminder = 'Buwai ki date dal dein, fir din gin kar yaad dilayenge. / Add sowing date to see days.';
  else if (daysCompleted < 0) reminder = `Buwai ${Math.abs(daysCompleted)} din baad hai. Beej aur khad taiyaar rakhein.`;
  else if (daysToHarvest !== null && daysToHarvest < 0) reminder = 'Katai ki date nikal gayi hai. Fasal check karke katai/bikri ka record dal dein.';
  else if (daysToHarvest !== null && daysToHarvest <= 14) reminder = `Katai me sirf ${daysToHarvest} din bache hain. Mazdoor, bori aur gaadi taiyaar rakhein.`;
  else if (stage === 'flowering') reminder = 'Phool ka samay hai. Paani ki kami na ho, keede check karein.';
  else if (stage === 'harvest-ready') reminder = 'Fasal katai ke liye taiyaar lagti hai. Dana check karke katai karein.';
  else reminder = `Fasal ${daysCompleted} din ki ho gayi hai. Hafta me ek baar photo jaanch aur khad-paani check karein.`;
  return {
    cropId: crop.id, cropName: crop.cropName, variety: crop.variety || '', season: crop.season || '',
    status: crop.status || 'active', stage, stageHindi: STAGE_HINDI[stage],
    nextStage, nextStageHindi: nextStage ? STAGE_HINDI[nextStage] : null,
    sowingDate: crop.sowingDate || null, expectedHarvestDate: crop.expectedHarvestDate || null,
    daysCompleted, daysToHarvest, totalDays, progressPercent, reminder,
    note: 'Ye aam yaad-dihani hai, fasal ki asal halat khet me dekh kar tay karein. / General reminder only, check crop in field.',
  };
}
module.exports.parseWeights = parseWeights;
module.exports.wazanHisaab = wazanHisaab;
module.exports.cropCalendar = cropCalendar;
module.exports.CROP_STAGES = CROP_STAGES;

// --- Aaj Spray Karein ya Nahi? Mausam dekh kar simple salah ---
// Hawa, baarish aur garmi dekh kar faisla. Koi exact chemical dose nahi.
function sprayAdvice(weather, options = {}) {
  const w = weather || {};
  const num = (v, d) => (v === undefined || v === null || v === '' || !Number.isFinite(Number(v)) ? d : Number(v));
  const temperature = num(w.temperature, null);
  const humidity = num(w.humidity, null);
  const windSpeed = num(w.windSpeed, null);
  const rainfall = num(w.rainfall, 0);
  const forecastRain = num(w.forecastRain ?? (w.forecast && w.forecast[0] ? w.forecast[0].rainfall : null), 0);
  const hour = num(options.hourIST, Number(new Intl.DateTimeFormat('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date())));
  const reasons = []; const reasonsEn = []; let stop = false; let caution = false;
  const add = (hi, en, level) => { reasons.push(hi); reasonsEn.push(en); if (level === 'stop') stop = true; if (level === 'caution') caution = true; };
  if (rainfall > 0.2) add(`Abhi baarish ho rahi hai (${rainfall} mm). Dawa dhul jayegi, paisa barbaad hoga.`, `It is raining now (${rainfall} mm). Spray will wash off.`, 'stop');
  else if (forecastRain >= 2) add(`Aaj baarish ka andaz hai (${forecastRain} mm). Spray ruk jayein, baarish ke baad karein.`, `Rain is expected today (${forecastRain} mm). Wait until after the rain.`, 'stop');
  else add('Baarish ka khatra kam hai, dawa patto par tikegi.', 'Rain risk is low, spray will stay on leaves.', 'ok');
  if (windSpeed !== null && windSpeed > 15) add(`Hawa tez hai (${Math.round(windSpeed)} km/h). Dawa ud kar dusre khet me jayegi aur aap par bhi pad sakti hai.`, `Wind is strong (${Math.round(windSpeed)} km/h). Spray will drift away.`, 'stop');
  else if (windSpeed !== null && windSpeed > 10) add(`Hawa thodi tez hai (${Math.round(windSpeed)} km/h). Hawa ki disha dekh kar, neeche se spray karein.`, `Wind is a little strong (${Math.round(windSpeed)} km/h). Spray low, with the wind direction.`, 'caution');
  else if (windSpeed !== null) add(`Hawa halki hai (${Math.round(windSpeed)} km/h), spray sahi jagah padega.`, `Wind is light (${Math.round(windSpeed)} km/h), spray will land correctly.`, 'ok');
  if (temperature !== null && temperature >= 35) add(`Garmi zyada hai (${Math.round(temperature)}°C). Dopahar me spray se patte jal sakte hain.`, `It is very hot (${Math.round(temperature)}°C). Midday spray can burn leaves.`, 'stop');
  else if (temperature !== null && temperature >= 32) add(`Garmi hai (${Math.round(temperature)}°C). Subah jaldi ya shaam ko spray karein, dopahar me nahi.`, `It is hot (${Math.round(temperature)}°C). Spray early morning or evening, not at noon.`, 'caution');
  else if (temperature !== null) add(`Tapman sahi hai (${Math.round(temperature)}°C).`, `Temperature is fine (${Math.round(temperature)}°C).`, 'ok');
  if (humidity !== null && humidity < 40) add(`Hawa me nami kam hai (${Math.round(humidity)}%). Dawa jaldi sukh jayegi, subah/shaam karein.`, `Humidity is low (${Math.round(humidity)}%). Spray in morning or evening.`, 'caution');
  else if (humidity !== null && humidity > 90) add(`Nami bahut zyada hai (${Math.round(humidity)}%), patte geele honge. Patte sukhne dein, fir spray karein.`, `Humidity is very high (${Math.round(humidity)}%). Let leaves dry first.`, 'caution');
  const decision = stop ? 'ruk-jayein' : 'spray-karein';
  const bestTime = hour < 9 ? 'Aaj subah 9 baje se pehle, ya shaam 4–6 baje'
    : hour < 16 ? 'Aaj shaam 4–6 baje (dopahar ki garmi me nahi)'
    : hour < 18 ? 'Abhi shaam ka samay sahi hai, 6 baje tak kar lein'
    : 'Kal subah 6–9 baje, andhere me spray na karein';
  const bestTimeEn = hour < 9 ? 'Today before 9 AM, or 4–6 PM'
    : hour < 16 ? 'Today 4–6 PM (not in midday heat)'
    : hour < 18 ? 'Evening time is right now, finish by 6 PM'
    : 'Tomorrow 6–9 AM, do not spray in the dark';
  return {
    decision, canSpray: !stop, caution: !stop && caution,
    title: stop ? 'Aaj ruk jayein ✋' : caution ? 'Spray kar sakte hain, savdhani se ⚠️' : 'Aaj spray kar sakte hain ✅',
    titleEn: stop ? 'Wait today ✋' : caution ? 'You can spray, with care ⚠️' : 'You can spray today ✅',
    reasons, reasonsEn, bestTime, bestTimeEn,
    safety: [
      'Mask, dastane aur lambi baju wale kapde pehnein.',
      'Dawa ke packet par likha label dhyaan se padhein, wahi matra dein jo label par hai.',
      'Hawa ki disha me khade na hon, baccho aur janwaron ko door rakhein.',
      'Spray ke baad haath-muh sabun se dhoyein, khana-peena baad me karein.',
    ],
    safetyEn: [
      'Wear a mask, gloves and full-sleeve clothes.',
      'Read the label on the packet carefully and use only the quantity written there.',
      'Do not stand in the wind direction; keep children and animals away.',
      'Wash hands and face with soap after spraying.',
    ],
    weather: { temperature, apparentTemperature: num(w.apparentTemperature, null), minTemp: num(w.minTemp ?? (w.forecast && w.forecast[0] ? w.forecast[0].minTemp : null), null), maxTemp: num(w.maxTemp ?? (w.forecast && w.forecast[0] ? w.forecast[0].maxTemp : null), null), rainChance: num(w.rainChance ?? (w.forecast && w.forecast[0] ? w.forecast[0].rainChance : null), null), humidity, windSpeed, rainfall, forecastRain },
    isDemo: !!w.isDemo, source: w.source || 'Demo mausam',
    note: 'Ye mausam par based aam salah hai. Dawa ki exact matra yaha nahi di gayi hai — label aur local agriculture expert se confirm karein. / General weather-based advice only, no exact chemical dose.',
  };
}
const DEMO_SPRAY_SCENARIOS = {
  'sahi-din': { temperature: 27, apparentTemperature: 28, minTemp: 18, maxTemp: 29, rainChance: 10, humidity: 62, windSpeed: 6, rainfall: 0, forecastRain: 0, isDemo: true, source: 'DEMO mausam — sahi din (demo)' },
  'baarish': { temperature: 24, apparentTemperature: 25, minTemp: 21, maxTemp: 26, rainChance: 90, humidity: 88, windSpeed: 9, rainfall: 3.2, forecastRain: 8, isDemo: true, source: 'DEMO mausam — baarish wala din (demo)' },
  'tez-hawa': { temperature: 30, apparentTemperature: 31, minTemp: 20, maxTemp: 32, rainChance: 20, humidity: 55, windSpeed: 22, rainfall: 0, forecastRain: 0, isDemo: true, source: 'DEMO mausam — tez hawa wala din (demo)' },
};
module.exports.sprayAdvice = sprayAdvice;
module.exports.DEMO_SPRAY_SCENARIOS = DEMO_SPRAY_SCENARIOS;

// --- Aaj Paani Dein ya Nahi? Sinchai salah ---
// Mitti ki nami + baarish ka andaz dekh kar faisla. Paani ki exact matra nahi.
function irrigationAdvice(weather, soilMoisture, options = {}) {
  const w = weather || {};
  const num = (v, d) => (v === undefined || v === null || v === '' || !Number.isFinite(Number(v)) ? d : Number(v));
  const moisture = num(soilMoisture, null);
  const temperature = num(w.temperature, null);
  const rainfall = num(w.rainfall, 0);
  const forecastRain = num(w.forecastRain ?? (w.forecast && w.forecast[0] ? w.forecast[0].rainfall : null), 0);
  const rainChance = num(w.rainChance ?? (w.forecast && w.forecast[0] ? w.forecast[0].rainChance : null), null);
  const hour = num(options.hourIST, Number(new Intl.DateTimeFormat('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date())));
  const reasons = []; const reasonsEn = []; let wait = false; let give = false;
  const add = (hi, en, level) => { reasons.push(hi); reasonsEn.push(en); if (level === 'wait') wait = true; if (level === 'give') give = true; };
  if (rainfall > 0.2) add(`Abhi baarish ho rahi hai (${rainfall} mm). Aaj paani dene ki zarurat nahi.`, `It is raining now (${rainfall} mm). No need to irrigate today.`, 'wait');
  else if (forecastRain >= 5) add(`Aaj baarish ka andaz hai (${forecastRain} mm). Paani ruk jayein, baarish ka paani kaam aayega aur bijli-diesel bachega.`, `Rain is expected today (${forecastRain} mm). Wait, rain water will help and save electricity/diesel.`, 'wait');
  else if (rainChance !== null && rainChance >= 70) add(`Baarish ka chance zyada hai (${Math.round(rainChance)}%). Ek din ruk kar dekhein.`, `Rain chance is high (${Math.round(rainChance)}%). Wait one day and check.`, 'wait');
  else add('Baarish ka bharosa nahi hai, paani ka faisla mitti ki nami se hoga.', 'Rain is not expected, so decide from soil moisture.', 'ok');
  if (moisture === null) add('Mitti ki nami ka record nahi hai. 4-6 inch gehrai par mitti haath se dabaa kar dekhein: gulla bane to nami hai, bikhar jaye to sookhi hai.', 'No soil moisture record. Press soil at 4-6 inch depth: if it forms a ball it is moist, if it crumbles it is dry.', 'check');
  else if (moisture > 75) add(`Mitti bahut geeli hai (nami ${Math.round(moisture)}%). Zyada paani se jad sad sakti hai, aaj paani bilkul na dein.`, `Soil is very wet (moisture ${Math.round(moisture)}%). Extra water can rot roots, do not irrigate today.`, 'wait');
  else if (moisture >= 50) add(`Mitti me nami paryapt hai (${Math.round(moisture)}%). Aaj paani ki zarurat nahi, kal fir check karein.`, `Soil moisture is enough (${Math.round(moisture)}%). No irrigation needed today, check again tomorrow.`, 'wait');
  else if (moisture < 25) add(`Mitti sookhi hai (nami sirf ${Math.round(moisture)}%). Fasal ko paani chahiye, aaj sinchai karein.`, `Soil is dry (moisture only ${Math.round(moisture)}%). Crop needs water, irrigate today.`, 'give');
  else add(`Mitti ki nami madhyam hai (${Math.round(moisture)}%). Patte murjhaye dikhein to paani dein, warna ek din ruk sakte hain.`, `Soil moisture is medium (${Math.round(moisture)}%). Irrigate if leaves look wilted, else you can wait a day.`, 'check');
  if (temperature !== null && temperature >= 38) add(`Garmi bahut zyada hai (${Math.round(temperature)}°C). Paani dopahar me na dein, subah jaldi ya shaam ko dein, warna paani ud jayega.`, `It is very hot (${Math.round(temperature)}°C). Irrigate early morning or evening, not at noon.`, 'ok');
  const decision = wait ? 'ruk-jayein' : give ? 'paani-dein' : 'check-karein';
  const bestTime = hour < 9 ? 'Aaj subah 9 baje se pehle, ya shaam 4–6 baje' : hour < 16 ? 'Aaj shaam 4–6 baje (dopahar ki garmi me nahi)' : hour < 18 ? 'Abhi shaam ka samay sahi hai, 6 baje tak kar lein' : 'Kal subah 6–9 baje';
  const bestTimeEn = hour < 9 ? 'Today before 9 AM, or 4–6 PM' : hour < 16 ? 'Today 4–6 PM (not in midday heat)' : hour < 18 ? 'Evening time is right now, finish by 6 PM' : 'Tomorrow 6–9 AM';
  return {
    decision, shouldIrrigate: decision === 'paani-dein',
    title: decision === 'paani-dein' ? 'Aaj paani dein 💧' : decision === 'ruk-jayein' ? 'Aaj paani ruk jayein ✋' : 'Pehle mitti check karein 🤲',
    titleEn: decision === 'paani-dein' ? 'Irrigate today 💧' : decision === 'ruk-jayein' ? 'Wait, do not irrigate today ✋' : 'Check soil first 🤲',
    reasons, reasonsEn, bestTime, bestTimeEn,
    tips: ['Paani subah ya shaam dein, dopahar me paani zyada udta hai.', 'Khet me paani khada na rakhein, nikasi ka rasta saaf rakhein.', 'Paani dene ke baad Kaam-Kaj page par sinchai ka record likh dein.'],
    tipsEn: ['Irrigate in morning or evening; midday water evaporates more.', 'Do not let water stand in the field; keep drainage clear.', 'After irrigating, record it on the Activities page.'],
    weather: { temperature, rainfall, forecastRain, rainChance, humidity: num(w.humidity, null), windSpeed: num(w.windSpeed, null) },
    soilMoisture: moisture,
    isDemo: !!w.isDemo, source: w.source || 'Demo mausam',
    note: 'Ye mitti ki nami aur mausam par based aam salah hai. Paani ki exact matra yaha nahi di gayi hai — fasal aur mitti dekh kar tay karein. / General advice only, no exact water quantity.',
  };
}
const DEMO_IRRIGATION_SCENARIOS = {
  'sookhi-mitti': { weather: { temperature: 33, humidity: 42, windSpeed: 7, rainfall: 0, forecastRain: 0, rainChance: 10, isDemo: true, source: 'DEMO mausam — sookhi mitti wala din (demo)' }, soilMoisture: 18 },
  'baarish-ane-wali': { weather: { temperature: 26, humidity: 80, windSpeed: 9, rainfall: 0, forecastRain: 12, rainChance: 90, isDemo: true, source: 'DEMO mausam — baarish ane wali hai (demo)' }, soilMoisture: 30 },
  'geeli-mitti': { weather: { temperature: 28, humidity: 70, windSpeed: 6, rainfall: 0, forecastRain: 0, rainChance: 20, isDemo: true, source: 'DEMO mausam — geeli mitti wala din (demo)' }, soilMoisture: 82 },
};
module.exports.irrigationAdvice = irrigationAdvice;
module.exports.DEMO_IRRIGATION_SCENARIOS = DEMO_IRRIGATION_SCENARIOS;

// --- Beej Hisaab: fasal + khet size se beej kitna lagega ---
// Aam seed rate (kg per acre) — packet label / local expert se confirm karein.
const SEED_RATES = {
  gehu: { hi: 'Gehu (Wheat)', en: 'Wheat', kgPerAcre: 40 },
  dhan: { hi: 'Dhan (Paddy, nursery)', en: 'Paddy (nursery)', kgPerAcre: 10 },
  makka: { hi: 'Makka (Maize)', en: 'Maize', kgPerAcre: 8 },
  soyabean: { hi: 'Soyabean', en: 'Soybean', kgPerAcre: 30 },
  sarso: { hi: 'Sarso (Mustard)', en: 'Mustard', kgPerAcre: 2 },
  chana: { hi: 'Chana (Chickpea)', en: 'Chickpea', kgPerAcre: 30 },
  arhar: { hi: 'Arhar (Pigeon pea)', en: 'Pigeon pea', kgPerAcre: 8 },
  moong: { hi: 'Moong', en: 'Moong', kgPerAcre: 8 },
};
function seedCalc(crop, area, unit) {
  const c = SEED_RATES[String(crop || '').toLowerCase()];
  const a = Number(area);
  if (!c || !Number.isFinite(a) || a <= 0 || a > 10000) return null;
  const acres = unit === 'hectare' ? a * 2.47105 : unit === 'bigha' ? a * 0.625 : a;
  const totalKg = Math.round(c.kgPerAcre * acres * 10) / 10;
  return { crop, cropHi: c.hi, cropEn: c.en, area: a, unit: unit || 'acre', acres: Math.round(acres * 100) / 100,
    kgPerAcre: c.kgPerAcre, totalKg, totalQuintal: Math.round(totalKg / 100 * 1000) / 1000,
    isDemo: true, source: 'Aam seed rate par based hisaab (DEMO/general)',
    note: 'Ye aam andaz hai. Beej packet par likhi matra aur apne ilake ke agriculture expert se confirm karke hi beej kharidein. / General estimate only; confirm from seed packet label and local expert.' };
}
module.exports.seedCalc = seedCalc;
module.exports.SEED_RATES = SEED_RATES;

// --- Paudha Hisaab: khet size + doori se kul paudhe ---
// Sirf ganit hai: kul jagah / (line ki doori x paudhe ki doori).
// Medh, rasta aur khali jagah se asal sankhya kam hogi, isliye andaz hai.
function plantCalc(area, unit, rowSpacingCm, plantSpacingCm) {
  const a = Number(area); const row = Number(rowSpacingCm); const plant = Number(plantSpacingCm);
  if (!Number.isFinite(a) || a <= 0 || a > 10000) return null;
  if (!Number.isFinite(row) || row < 5 || row > 1000) return null;
  if (!Number.isFinite(plant) || plant < 5 || plant > 1000) return null;
  const acres = unit === 'hectare' ? a * 2.47105 : unit === 'bigha' ? a * 0.625 : a;
  const areaSqM = unit === 'hectare' ? a * 10000 : acres * 4046.86;
  const perPlantSqM = (row / 100) * (plant / 100);
  const totalPlants = Math.floor(areaSqM / perPlantSqM);
  if (totalPlants <= 0) return null;
  return { area: a, unit: unit || 'acre', acres: Math.round(acres * 100) / 100,
    rowSpacingCm: row, plantSpacingCm: plant,
    totalPlants, plantsPerAcre: Math.floor(4046.86 / perPlantSqM),
    withExtra: Math.ceil(totalPlants * 1.05),
    isDemo: true, source: 'Doori par based ganit hisaab (DEMO/general)',
    note: 'Ye andaz hai. Medh, rasta aur khali jagah nikalne par asal paudhe kam lagenge. Fasal ke hisab se sahi doori local expert se confirm karein. 5% extra khali jagah bharne ke liye rakha hai. / Estimate only; confirm spacing for your crop with a local expert.' };
}
module.exports.plantCalc = plantCalc;

// --- Khet Naap Hisaab: lambai x chaudi se acre/hectare/bigha ---
function landCalc(length, width, unit) {
  const l = Number(length); const w = Number(width);
  if (!Number.isFinite(l) || l <= 0 || l > 100000) return null;
  if (!Number.isFinite(w) || w <= 0 || w > 100000) return null;
  const sqFt = unit === 'meter' ? l * w * 10.7639 : l * w;
  const acres = sqFt / 43560;
  if (acres <= 0 || acres > 10000) return null;
  const r = (n, d=3) => Math.round(n * 10**d) / 10**d;
  return { length: l, width: w, unit: unit === 'meter' ? 'meter' : 'feet',
    sqFt: Math.round(sqFt), sqMeter: r(sqFt / 10.7639, 1),
    acres: r(acres), hectares: r(acres / 2.47105), bigha: r(acres / 0.625, 2),
    isDemo: true, source: 'Lambai x chaudi ganit hisaab (DEMO/general)',
    note: 'Ye chaukor (rectangle) khet ka andaz hai. Tedha-medha khet ho to asal naap alag hoga. Bigha har ilake me alag hota hai, yaha 1 bigha = 0.625 acre andaz liya hai. Sarkari kaam ke liye khatauni/lekhpal se pakka naap karayein. / Estimate only; get official measurement for records.' };
}
module.exports.landCalc = landCalc;


// --- Upaj Andaz Hisaab: khet size + per acre andaz se kul upaj aur paisa ---
// Sirf aapke diye number par ganit hai. Asli upaj mausam, mitti, beej aur
// dekhbhal par nirbhar hai, isliye ye pakki upaj nahi, sirf andaz hai.
function yieldCalc(area, unit, quintalPerAcre, ratePerQuintal) {
  const a = Number(area); const q = Number(quintalPerAcre);
  const rate = ratePerQuintal === undefined || ratePerQuintal === null || ratePerQuintal === '' ? null : Number(ratePerQuintal);
  if (!Number.isFinite(a) || a <= 0 || a > 10000) return null;
  if (!Number.isFinite(q) || q <= 0 || q > 1000) return null;
  if (rate !== null && (!Number.isFinite(rate) || rate < 0 || rate > 1000000)) return null;
  const acres = unit === 'hectare' ? a * 2.47105 : unit === 'bigha' ? a * 0.625 : a;
  const totalQuintal = Math.round(acres * q * 100) / 100;
  return { area: a, unit: unit || 'acre', acres: Math.round(acres * 100) / 100,
    quintalPerAcre: q, totalQuintal, totalKg: Math.round(totalQuintal * 100),
    ratePerQuintal: rate, totalMoney: rate ? Math.round(totalQuintal * rate) : null,
    isDemo: true, source: 'Aapke diye andaz par ganit hisaab (DEMO/andaz)',
    note: 'Ye sirf andaz hai, pakki upaj nahi. Asli upaj mausam, mitti, beej aur dekhbhal par nirbhar hai. Rate mandi me badalta rehta hai, bechne se pehle asli mandi bhav dekhein. / Estimate only; actual yield and price will differ.' };
}
module.exports.yieldCalc = yieldCalc;

// --- Khad Bori Hisaab: khet size + per acre khad se kul bori aur kharcha ---
// App khad ki dose nahi batata. Dose kisan apni/expert ki salah se likhta hai,
// yaha sirf usi number par ganit hai: kul kg, kitni bori, kitna kharcha.
function khadCalc(area, unit, kgPerAcre, bagKg, pricePerBag) {
  const a = Number(area); const kg = Number(kgPerAcre);
  const bag = bagKg === undefined || bagKg === null || bagKg === '' ? 50 : Number(bagKg);
  const price = pricePerBag === undefined || pricePerBag === null || pricePerBag === '' ? null : Number(pricePerBag);
  if (!Number.isFinite(a) || a <= 0 || a > 10000) return null;
  if (!Number.isFinite(kg) || kg <= 0 || kg > 2000) return null;
  if (!Number.isFinite(bag) || bag < 1 || bag > 200) return null;
  if (price !== null && (!Number.isFinite(price) || price < 0 || price > 1000000)) return null;
  const acres = unit === 'hectare' ? a * 2.47105 : unit === 'bigha' ? a * 0.625 : a;
  const totalKg = Math.round(acres * kg * 10) / 10;
  const fullBags = Math.floor(totalKg / bag);
  const remainingKg = Math.round((totalKg - fullBags * bag) * 10) / 10;
  const bagsToBuy = Math.ceil(totalKg / bag);
  return { area: a, unit: unit || 'acre', acres: Math.round(acres * 100) / 100,
    kgPerAcre: kg, bagKg: bag, totalKg, fullBags, remainingKg, bagsToBuy,
    pricePerBag: price, totalCost: price ? bagsToBuy * price : null,
    isDemo: true, source: 'Aapke diye dose par ganit hisaab (DEMO/andaz)',
    note: 'App khad ki dose nahi batata — dose mitti jaanch ya expert ki salah se lein, zyada khad fasal aur mitti dono ko nuksan karta hai. Bori ka wazan aur daam dukaan par confirm karein. / Estimate only; take the dose from soil test or expert advice.' };
}
module.exports.khadCalc = khadCalc;

// --- Mazdoor Hisaab: mazdoor x din x roz ki mazdoori se kul kharcha ---
// Sirf aapke diye number par ganit hai. Asli mazdoori jagah aur kaam par
// alag hoti hai, isliye rate apne yaha confirm karke likhein.
function majdoorCalc(workers, days, dailyWage, extraCost) {
  const w = Number(workers); const d = Number(days); const wage = Number(dailyWage);
  const extra = extraCost === undefined || extraCost === null || extraCost === '' ? 0 : Number(extraCost);
  if (!Number.isInteger(w) || w <= 0 || w > 10000) return null;
  if (!Number.isFinite(d) || d <= 0 || d > 366) return null;
  if (!Number.isFinite(wage) || wage <= 0 || wage > 100000) return null;
  if (!Number.isFinite(extra) || extra < 0 || extra > 10000000) return null;
  const workerDays = Math.round(w * d * 100) / 100;
  const wageCost = Math.round(workerDays * wage);
  return { workers: w, days: d, dailyWage: wage, workerDays, wageCost,
    extraCost: extra, totalCost: wageCost + extra,
    isDemo: true, source: 'Aapke diye number par ganit hisaab (DEMO/andaz)',
    note: 'Ye sirf hisaab hai. Asli mazdoori jagah, kaam aur mausam par alag hoti hai — kaam shuru karne se pehle mazdoori pakki kar lein. Khana/auzaar ka kharcha alag se jodein. / Estimate only; confirm the local wage first.' };
}
module.exports.majdoorCalc = majdoorCalc;

// --- Bhandaran Hisaab: godown/cold-storage kiraya ---
// Sirf aapke diye number par ganit hai. Asli kiraya godown aur jagah par
// alag hota hai, isliye rate pehle confirm karke likhein.
function bhandaranCalc(quintal, months, ratePerQuintalMonth, extraCost) {
  const q = Number(quintal); const m = Number(months); const rate = Number(ratePerQuintalMonth);
  const extra = extraCost === undefined || extraCost === null || extraCost === '' ? 0 : Number(extraCost);
  if (!Number.isFinite(q) || q <= 0 || q > 1000000) return null;
  if (!Number.isFinite(m) || m <= 0 || m > 120) return null;
  if (!Number.isFinite(rate) || rate <= 0 || rate > 100000) return null;
  if (!Number.isFinite(extra) || extra < 0 || extra > 10000000) return null;
  const rentCost = Math.round(q * m * rate);
  const totalCost = rentCost + extra;
  return { quintal: q, months: m, ratePerQuintalMonth: rate, rentCost,
    extraCost: extra, totalCost,
    perQuintalCost: Math.round((totalCost / q) * 100) / 100,
    isDemo: true, source: 'Aapke diye number par ganit hisaab (DEMO/andaz), LIVE kiraya nahi hai',
    note: 'Ye sirf hisaab hai. Asli kiraya godown, jagah aur fasal par alag hota hai — fasal rakhne se pehle kiraya aur rasid pakki kar lein. Loading/transport kharcha alag se jodein. / Estimate only; confirm the storage rent and receipt first.' };
}
module.exports.bhandaranCalc = bhandaranCalc;

// --- Dhulai Hisaab: fasal mandi/godown le jaane ka kharcha ---
// Sirf aapke diye number par ganit hai. Asli kiraya doori, gaadi aur
// jagah par alag hota hai, isliye rate pehle confirm karke likhein.
function dhulaiCalc(quintal, trips, ratePerTrip, extraCost) {
  const q = Number(quintal); const t = Number(trips); const rate = Number(ratePerTrip);
  const extra = extraCost === undefined || extraCost === null || extraCost === '' ? 0 : Number(extraCost);
  if (!Number.isFinite(q) || q <= 0 || q > 1000000) return null;
  if (!Number.isInteger(t) || t <= 0 || t > 10000) return null;
  if (!Number.isFinite(rate) || rate <= 0 || rate > 1000000) return null;
  if (!Number.isFinite(extra) || extra < 0 || extra > 10000000) return null;
  const transportCost = Math.round(t * rate);
  const totalCost = transportCost + extra;
  return { quintal: q, trips: t, ratePerTrip: rate, transportCost,
    extraCost: extra, totalCost,
    perQuintalCost: Math.round((totalCost / q) * 100) / 100,
    isDemo: true, source: 'Aapke diye number par ganit hisaab (DEMO/andaz), LIVE kiraya nahi hai',
    note: 'Ye sirf hisaab hai. Asli dhulai kiraya doori, gaadi aur jagah par alag hota hai — fasal bharne se pehle kiraya pakka kar lein. Loading kharcha alag se jodein. / Estimate only; confirm the transport rate first.' };
}
module.exports.dhulaiCalc = dhulaiCalc;

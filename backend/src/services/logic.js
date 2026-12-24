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
  const m = String(message || '').toLowerCase();
  const cropLine = context && context.crop ? `Your crop record: ${context.crop.cropName} (${context.crop.stage || 'stage not set'}). ` : '';
  let answer;
  if (m.includes('paani') || m.includes('irrigat') || m.includes('sinchai')) answer = 'Irrigation depends on soil moisture. Check moisture 4-6 inch deep by hand; if dry and no rain forecast, irrigate in morning/evening. Add a soil reading in AgroSetu for a specific recommendation.';
  else if (m.includes('baarish') || m.includes('rain') || m.includes('mausam') || m.includes('weather')) answer = 'Check the Weather page for your farm location (Open-Meteo live data). If heavy rain is forecast, delay spraying and fertilizer and clear drainage.';
  else if (m.includes('beemari') || m.includes('disease') || m.includes('pest') || m.includes('keeda') || m.includes('yellow') || m.includes('peela')) answer = 'Upload a clear crop photo on the AI Analysis page with your observation. AI result shows uncertainty; confirm with local agriculture expert before any spray. No chemical dosage is given without expert advice.';
  else if (m.includes('mandi') || m.includes('bhav') || m.includes('price') || m.includes('bech')) answer = 'Mandi page shows clearly labelled DEMO prices only (live mandi feed is not connected). Record your actual sale with buyer/mandi, quantity and rate to calculate net return correctly.';
  else if (m.includes('khad') || m.includes('fertilizer') || m.includes('npk')) answer = 'Fertilizer should follow your soil health card and local recommendation. Add soil pH/NPK reading, then generate recommendations. Exact dosage needs expert confirmation.';
  else answer = 'I can help with irrigation, weather precaution, crop disease photo analysis, fertilizer planning, harvest and mandi sale records. Ask in Hindi or English, for example: "sinchai kab karu?" or "mandi me bechne par hisaab kaise hoga?"';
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
function csvEscape(v) { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
function financeReportCsv({ summary, harvests = [], sales = [], expenses = [], farmer = '', title = 'AgroSetu AI Finance Report', generatedAt = new Date() }) {
  const when = new Date(generatedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST';
  const row = (...cells) => cells.map(csvEscape).join(',');
  const lines = [row(title), row('Kisan / Farmer', farmer || '-'), row('Tareekh / Date', when), '',
    row('Vivaran (Hindi)', 'Detail (English)', 'Matra / Rakam (Value)'),
    row('Kul katai', 'Total harvest quantity', summary.totalHarvestQuantity),
    row('Kul bikri', 'Total sold quantity', summary.totalSoldQuantity),
    row('Bacha hua', 'Remaining quantity', summary.remainingQuantity),
    row('Kul aamdani', 'Gross revenue (INR)', summary.grossRevenue),
    row('Kharcha', 'Total expenses (INR)', summary.totalExpenses),
    row('Transport kharcha', 'Transport expenses (INR)', summary.transportExpenses),
    row('Katauti', 'Deductions (INR)', summary.deductions),
    row('Anumanit shudh aamdani', 'Estimated net return (INR)', summary.estimatedNetReturn), '',
    row('Katai / Harvests'), row('Tareekh / Date', 'Fasal / Crop', 'Matra / Quantity', 'Ikai / Unit', 'Guna / Grade'),
    ...harvests.map(h => row(h.date, h.cropName, h.quantity, h.unit, h.grade || '')),
    '', row('Bikri / Sales'), row('Tareekh / Date', 'Kharidne wala / Buyer', 'Matra / Quantity', 'Ikai / Unit', 'Rate (INR)', 'Kul rakam / Gross (INR)', 'Katauti / Deductions (INR)', 'Transport (INR)'),
    ...sales.map(x => row(x.date, x.buyer, x.quantity, x.unit, x.rate, x.gross, x.deductions || 0, x.transportCost || 0)),
    '', row('Kharcha / Expenses'), row('Tareekh / Date', 'Prakar / Category', 'Rakam / Amount (INR)', 'Note / Notes'),
    ...expenses.map(e => row(e.date, e.category, e.amount, e.notes || '')),
    '', row('Note', 'Shudh aamdani = kul aamdani - kharcha - transport - katauti. Koi kharcha likha na ho to ye sirf anuman hai.')];
  // BOM: Excel me Hindi akshar sahi khulte hain. CRLF: Excel row sahi todta hai.
  return '\uFEFF' + lines.join('\r\n');
}
module.exports.validatePassword = validatePassword;
module.exports.passwordStrength = passwordStrength;
module.exports.financeReportCsv = financeReportCsv;
module.exports.csvEscape = csvEscape;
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

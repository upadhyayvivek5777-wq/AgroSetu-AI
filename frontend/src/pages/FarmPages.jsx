import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../api.js';
import { useApp } from '../context/AppContext.jsx';
import { PageTitle, Loading, ErrorBox, Empty, Field, Select, inr, BarChart, Avatar, ConfirmDialog } from '../components/ui.jsx';
import { StateDistrictSelect } from './ToolsPages.jsx';

export function Dashboard() {
  const { t, user, lang } = useApp(); const [data, setData] = useState(null); const [fin, setFin] = useState(null); const [err, setErr] = useState('');
  const [weather, setWeather] = useState(null); const [weatherState, setWeatherState] = useState('loading');
  useEffect(() => {
    let alive = true;
    Promise.all([api.get('/dashboard'), api.get('/finance/summary')]).then(async ([a, b]) => {
      if (!alive) return;
      setData(a.data); setFin(b.data.summary);
      const farm = (a.data.farms || []).find(f => f.latitude !== null && f.latitude !== undefined && f.longitude !== null && f.longitude !== undefined);
      if (!farm) { setWeatherState('no-location'); return; }
      try {
        const w = await api.get('/weather', { params: { farmId: farm.id } });
        if (alive) { setWeather({ ...w.data.weather, farmName: farm.name }); setWeatherState('ready'); }
      } catch { if (alive) setWeatherState('unavailable'); }
    }).catch(e => { if (alive) setErr(errMsg(e)); });
    return () => { alive = false; };
  }, []);
  if (err) return <main><PageTitle>{t('dashboard')}</PageTitle><ErrorBox msg={err} /></main>;
  if (!data) return <main><PageTitle>{t('dashboard')}</PageTitle><Loading /></main>;
  const hour = Number(new Intl.DateTimeFormat('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date()));
  const greeting = lang === 'hi'
    ? (hour < 12 ? 'सुप्रभात' : hour < 17 ? 'नमस्ते' : 'शुभ संध्या')
    : (hour < 12 ? 'Good morning' : hour < 17 ? 'Hello' : 'Good evening');
  const firstName = String(user?.name || '').replace(/^Demo Farmer \((.+)\)$/, '$1').split(' ')[0];
  const actions = lang === 'hi' ? [
    ['📸', 'Photo Jaanch', 'Fasal ki photo se bimari dekhein', '/ai'],
    ['⚖️', 'Wazan Hisaab', 'Bori ka wazan aur paisa jodein', '/wazan'],
    ['📅', 'Fasal Calendar', 'Buwai se katai tak ka samay dekhein', '/calendar'],
    ['💨', 'Aaj Spray Karein ya Nahi?', 'Mausam dekh kar dawa ka faisla', '/spray'],
    ['💧', 'Aaj Paani Dein ya Nahi?', 'Mitti ki nami aur baarish dekh kar sinchai ka faisla', '/sinchai'],
    ['🌱', 'Beej Hisaab', 'Beej kitna lagega, simple hisaab', '/beej'],
    ['🌿', 'Paudha Hisaab', 'Kul paudhe kitne lagenge, doori se hisaab', '/paudha'],
    ['📐', 'Khet Naap Hisaab', 'Lambai chaudi se acre bigha hisaab', '/naap'],
    ['🌾', 'Upaj Andaz Hisaab', 'Kul upaj quintal aur paisa andaz', '/upaj'],
  ] : [
    ['📸', 'Photo Check', 'Check crop disease from a photo', '/ai'],
    ['⚖️', 'Weight Account', 'Add bag weight and money', '/wazan'],
    ['📅', 'Crop Calendar', 'See sowing to harvest time', '/calendar'],
    ['💨', 'Spray Today or Not?', 'Weather-based spray decision', '/spray'],
    ['💧', 'Irrigate Today or Not?', 'Soil moisture and rain based irrigation decision', '/sinchai'],
    ['🌱', 'Seed Calculator', 'How much seed you need', '/beej'],
    ['🌿', 'Plant Calculator', 'How many plants you need', '/paudha'],
    ['📐', 'Land Measure', 'Length width to acre bigha', '/naap'],
    ['🌾', 'Yield Estimate', 'Total quintal and money estimate', '/upaj'],
  ];
  const summary = lang === 'hi' ? [
    ['🌾', 'Mere khet', data.counts.farms, '/farms'],
    ['🌱', 'Chal rahi fasal', data.todaySummary?.activeCrops ?? data.counts.crops, '/crops'],
    ['🔔', 'Nayi suchna', data.counts.unreadNotifications, '/notifications'],
    ['💰', 'Andaz munafa', fin ? inr(fin.estimatedNetReturn) : '-', '/finance'],
  ] : [
    ['🌾', 'My farms', data.counts.farms, '/farms'],
    ['🌱', 'Active crops', data.todaySummary?.activeCrops ?? data.counts.crops, '/crops'],
    ['🔔', 'New notices', data.counts.unreadNotifications, '/notifications'],
    ['💰', 'Estimated profit', fin ? inr(fin.estimatedNetReturn) : '-', '/finance'],
  ];
  return (
    <main className="farmer-dashboard">
      <section className="dashboard-hero" aria-label={lang === 'hi' ? 'Kisan ka swagat' : 'Farmer welcome'}>
        <div>
          <p className="dashboard-eyebrow">🌱 AgroSetu AI</p>
          <h1>{greeting}{firstName ? `, ${firstName}` : ''} 🙏</h1>
          <p className="dashboard-hero-text">{lang === 'hi' ? 'Aaj khet me kya karna hai, yahi se shuru karein. Bade button dabayein, pareshan hone ki baat nahi.' : 'Start today’s farm work from here. Tap a big button, no confusion.'}</p>
          <p className="project-one-look" aria-label={lang === 'hi' ? 'Project ek nazar me' : 'Project at a glance'}>{lang === 'hi' ? '🌾 Khet → 🌱 Fasal → 🌦️ Mausam → 📸 AI Jaanch → ⚖️ Wazan → 🏪 Mandi → 💰 Paisa' : '🌾 Farm → 🌱 Crop → 🌦️ Weather → 📸 AI Check → ⚖️ Weight → 🏪 Mandi → 💰 Money'}</p>
          <p className="dashboard-hero-text">{lang === 'hi' ? 'Ek hi app me kisan ka pura kaam — dekhte hi samajh jayega, step-by-step chalega.' : 'The farmer’s complete work in one app — clear at a glance, step by step.'}</p>
        </div>
        <div className="dashboard-today" aria-label="Aaj Ka Haal">
          <h2>🌅 Aaj Ka Haal</h2>
          {data.todaySummary && <p>{lang === 'hi'
            ? `${data.todaySummary.activeCrops} fasal chal rahi hai · ${data.todaySummary.pendingAdvice} salah baki hai · ${data.todaySummary.harvestSoon} fasal ki katai 14 din ke andar hai`
            : `${data.todaySummary.activeCrops} active crops · ${data.todaySummary.pendingAdvice} advice pending · ${data.todaySummary.harvestSoon} crops ready to harvest within 14 days`}</p>}
        </div>
      </section>

      <section className="dashboard-weather" aria-label={lang === 'hi' ? 'Aaj ka mausam' : 'Today weather'}>
        <div className="dashboard-weather-icon" aria-hidden="true">🌦️</div>
        <div className="dashboard-weather-main">
          <h2>{lang === 'hi' ? 'Aaj ka mausam' : 'Today’s weather'} {weatherState === 'ready' && weather && <span className="weather-live-badge">🟢 LIVE</span>}</h2>
          {weatherState === 'ready' && weather ? <>
            <p className="dashboard-temperature">🌡️ {Math.round(weather.temperature)}°C</p>
            <p className="dashboard-weather-range">
              {weather.minTemp != null && weather.maxTemp != null
                ? (lang === 'hi' ? `Aaj kam se kam ${Math.round(weather.minTemp)}°C · zyada se zyada ${Math.round(weather.maxTemp)}°C` : `Today min ${Math.round(weather.minTemp)}°C · max ${Math.round(weather.maxTemp)}°C`)
                : (lang === 'hi' ? 'Aaj ka min/max tapman abhi nahi mila' : 'Today min/max temperature not available')}
              {weather.apparentTemperature != null && (lang === 'hi' ? ` · Mehsoos hoga ${Math.round(weather.apparentTemperature)}°C` : ` · Feels like ${Math.round(weather.apparentTemperature)}°C`)}
            </p>
            <div className="dashboard-weather-grid">
              <div><strong>{Math.round(weather.humidity)}%</strong><small>💧 {lang === 'hi' ? 'Nami' : 'Humidity'}</small></div>
              <div><strong>{weather.rainChance != null ? Math.round(weather.rainChance) + '%' : '-'}</strong><small>🌧️ {lang === 'hi' ? 'Baarish ka chance' : 'Rain chance'}</small></div>
              <div><strong>{Math.round(weather.windSpeed ?? 0)} km/h</strong><small>💨 {lang === 'hi' ? 'Hawa ki speed' : 'Wind speed'}</small></div>
            </div>
            <p className="dashboard-weather-source">📍 {weather.farmName} · {lang === 'hi' ? 'Asli LIVE mausam (Open-Meteo)' : 'Live weather (Open-Meteo)'}</p>
          </> : weatherState === 'loading'
            ? <p>{lang === 'hi' ? 'Mausam la rahe hain…' : 'Loading weather…'}</p>
            : weatherState === 'unavailable'
              ? <p>{lang === 'hi' ? 'Asli mausam abhi nahi mil raha. Thodi der baad fir dekhein, manmani tapman nahi dikhayenge.' : 'Live weather is not available right now. We will not show a made-up temperature.'}</p>
              : <p>{lang === 'hi' ? 'Khet ki location dalo, tabhi yaha asli tapman dikhega. Manmani tapman nahi dikhayenge.' : 'Add your farm location to see the real temperature here. No made-up temperature.'} <Link to="/farms">{lang === 'hi' ? 'Location dalne jayein ›' : 'Add location ›'}</Link></p>}
        </div>
        <Link className="btn dashboard-weather-link" to="/soil-weather">{lang === 'hi' ? 'Pura mausam dekhein' : 'See full weather'}</Link>
      </section>

      <Link className="dashboard-demo-button" to="/demo">
        <span className="dashboard-demo-play" aria-hidden="true">▶️</span>
        <span>
          <strong>{lang === 'hi' ? 'Demo Chalao' : 'Run Demo'}</strong>
          <small>{lang === 'hi' ? '2 minute me pura project step-by-step dekho. Asli data nahi badlega.' : 'See the full project step by step in 2 minutes. Real data stays safe.'}</small>
        </span>
        <span className="dashboard-action-arrow" aria-hidden="true">›</span>
      </Link>

      <nav className="dashboard-actions" aria-label={lang === 'hi' ? 'Bade kaam wale button' : 'Main farm actions'}>
        {actions.map(([icon, title, text, to]) => (
          <Link key={to} className="dashboard-action" to={to}>
            <span className="dashboard-action-icon" aria-hidden="true">{icon}</span>
            <span><strong>{title}</strong><small>{text}</small></span>
            <span className="dashboard-action-arrow" aria-hidden="true">›</span>
          </Link>
        ))}
      </nav>

      <section className="dashboard-summary" aria-label={lang === 'hi' ? 'Mera hisaab' : 'My summary'}>
        {summary.map(([icon, title, value, to]) => (
          <Link key={title} className="dashboard-summary-card" to={to}>
            <span aria-hidden="true">{icon}</span><small>{title}</small><strong>{value}</strong>
          </Link>
        ))}
      </section>
      <section className="dashboard-one-place" aria-label={lang === 'hi' ? 'Mera data aur AI' : 'My data and AI'}>
        <Link className="dashboard-one-card" to="/ai"><span aria-hidden="true">💬</span><span><strong>{lang === 'hi' ? 'AI se kuch bhi poochhein' : 'Ask AI anything'}</strong><small>{lang === 'hi' ? 'Sawal likhein ya bole, jawab aur chat save rahegi' : 'Type or speak, answer and chat stay saved'}</small></span><span aria-hidden="true">›</span></Link>
        <Link className="dashboard-one-card" to="/profile"><span aria-hidden="true">💾</span><span><strong>{lang === 'hi' ? 'Mera data save karein' : 'Save my data'}</strong><small>{lang === 'hi' ? 'Profile se apna saara data ek file me download karein' : 'Download all your data in one file from Profile'}</small></span><span aria-hidden="true">›</span></Link>
      </section>
    </main>
  );
}

export function Farms() {
  const { t } = useApp(); const [farms, setFarms] = useState(null); const [fields, setFields] = useState([]);
  const [err, setErr] = useState(''); const [form, setForm] = useState({ name: '', location: '', village: '', state: 'Uttar Pradesh', district: 'Bhadohi', latitude: '', longitude: '', area: '', areaUnit: 'acre' });
  const [fieldForm, setFieldForm] = useState({ farmId: '', name: '', area: '', areaUnit: 'acre', soilType: '' });
  const [locState, setLocState] = useState('idle'); const [locMsg, setLocMsg] = useState('');
  const load = useCallback(() => Promise.all([api.get('/farms'), api.get('/fields')]).then(([a, b]) => { setFarms(a.data.items); setFields(b.data.items); }).catch(e => setErr(errMsg(e))), []);
  useEffect(() => { load(); }, [load]);
  const addFarm = async (e) => { e.preventDefault(); setErr('');
    try { await api.post('/farms', { ...form, area: Number(form.area) || undefined, latitude: form.latitude === '' ? undefined : Number(form.latitude), longitude: form.longitude === '' ? undefined : Number(form.longitude) }); setForm({ name: '', location: '', village: '', state: 'Uttar Pradesh', district: 'Bhadohi', latitude: '', longitude: '', area: '', areaUnit: 'acre' }); setLocState('idle'); setLocMsg(''); load(); }
    catch (e2) { setErr(errMsg(e2)); } };
  const addField = async (e) => { e.preventDefault(); setErr('');
    try { await api.post('/fields', { ...fieldForm, area: Number(fieldForm.area) || undefined }); setFieldForm({ farmId: '', name: '', area: '', areaUnit: 'acre', soilType: '' }); load(); }
    catch (e2) { setErr(errMsg(e2)); } };
  const del = async (kind, id) => { if (!window.confirm('Delete this record? / Ye record hataye?')) return;
    try { await api.delete(`/${kind}/${id}`); load(); } catch (e2) { setErr(errMsg(e2)); } };
  const useGps = () => {
    if (!window.isSecureContext || !navigator.geolocation) { setLocState('error'); setLocMsg('Is browser me location nahi mil rahi. Koi baat nahi, ye optional hai, farm bina location ke bhi ban jayega.'); return; }
    setLocState('loading'); setLocMsg('Location le rahe hain… browser Allow puche to Allow dabayein.');
    navigator.geolocation.getCurrentPosition(
      p => { setForm(f => ({ ...f, latitude: p.coords.latitude.toFixed(5), longitude: p.coords.longitude.toFixed(5) })); setLocState('done'); setLocMsg('✅ Location mil gayi hai. Ab neeche Add Farm dabayein, fir Dashboard par asli LIVE mausam dikhega.'); },
      e => { setLocState('error'); setLocMsg(e && e.code === 1 ? 'Location ki permission nahi mili. Browser me Allow dabayein, fir dobara try karein. Koi baat nahi, ye optional hai.' : e && e.code === 3 ? 'Location milne me der ho gayi. Khuli jagah me ja kar dobara button dabayein. Koi baat nahi, ye optional hai.' : 'Location abhi nahi mili. Thodi der baad dobara button dabayein. Koi baat nahi, ye optional hai.'); },
      { timeout: 15000, maximumAge: 60000 });
  };
  return (
    <main>
      <PageTitle img="/sections/khet.svg" imgAlt="Hara bhara khet aur tractor" sub="Farm pehle, fir uske andar fields (plots) jodein.">{t('farms')}</PageTitle>
      <ErrorBox msg={err} />
      <form className="card grid gap-3 sm:grid-cols-2 mt-3" onSubmit={addFarm}>
        <h2 className="font-bold sm:col-span-2">Add Farm / खेत जोड़ें</h2>
        <Field id="farm-name" label="Khet ka naam / Farm name *" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
        <Field id="farm-village" label="Village / Gaon" value={form.village} onChange={e => setForm({ ...form, village: e.target.value })} />
        <StateDistrictSelect idPrefix="farm" state={form.state} district={form.district} lang={t('dashboard') === 'Dashboard' ? 'en' : 'hi'} onChange={({ state, district }) => setForm(f => ({ ...f, state, district }))} />
        <div className="card" style={{ background: '#f7fbf2' }}>
          <p className="font-semibold">📍 Khet ki location (optional)</p>
          <p className="text-sm text-gray-600 mt-1">{form.latitude && form.longitude ? 'Location mil gayi hai. Mausam ke liye kaam aayegi.' : 'Mausam ke liye chahiye to neeche wala button dabayein. Na dabayein to bhi farm ban jayega.'}</p>
          <button className={`btn btn-secondary location-btn mt-2${locState === 'done' ? ' location-btn-done' : ''}`} type="button" onClick={useGps} disabled={locState === 'loading'}>{locState === 'loading' ? '⏳ Location le rahe hain…' : locState === 'done' ? '✅ Location mil gayi' : '📍 Meri location lo'}</button>
          {locMsg && <p className={`location-msg ${locState === 'error' ? 'location-msg-err' : 'location-msg-ok'}`} role="status" aria-live="polite">{locMsg}</p>}
        </div>
        <Field id="farm-area" label="Kul jagah / Total area" type="number" min="0" step="any" value={form.area} onChange={e => setForm({ ...form, area: e.target.value })} />
        <Select id="farm-unit" label="Jagah ki ikai / Area unit" value={form.areaUnit} onChange={e => setForm({ ...form, areaUnit: e.target.value })}><option>acre</option><option>hectare</option><option>bigha</option></Select>
        <div className="flex gap-2 sm:col-span-2"><button className="btn" type="submit">{t('add')} Farm</button></div>
      </form>
      {farms === null ? <div className="mt-4"><Loading /></div> : farms.length === 0 ? <div className="mt-4"><Empty /></div> : (
        <section className="grid-cards mt-4" aria-label="Your farms">
          {farms.map(f => (
            <article key={f.id} className="card">
              <h2 className="font-bold text-leaf-900">{f.name} {f.isDemo && <span className="badge badge-demo">{t('demo')}</span>}</h2>
              <p className="text-sm text-gray-600">{[f.village, f.district, f.state].filter(Boolean).join(', ') || f.location || '-'} · {f.area || '-'} {f.areaUnit || ''}</p>
              <p className="text-sm text-gray-600">{f.latitude && f.longitude ? '📍 Location save hai, mausam mil sakta hai.' : 'Location nahi di gayi (optional hai).'}</p>
              <h3 className="font-semibold mt-2">Plot / Fields</h3>
              <ul className="text-sm grid gap-1">
                {fields.filter(x => x.farmId === f.id).map(x => <li key={x.id} className="flex justify-between gap-2"><span>{x.name} — {x.area || '-'} {x.areaUnit || ''}, {x.soilType || ''}</span><button type="button" className="btn btn-danger" style={{ minHeight: 32, padding: '.2rem .6rem' }} onClick={() => del('fields', x.id)}>{t('delete')}</button></li>)}
                {fields.filter(x => x.farmId === f.id).length === 0 && <li className="text-gray-500">Abhi koi plot nahi hai / No field yet</li>}
              </ul>
              <button type="button" className="btn btn-danger mt-3" onClick={() => del('farms', f.id)}>{t('delete')} Farm</button>
            </article>))}
        </section>)}
      <form className="card grid gap-3 sm:grid-cols-2 mt-4" onSubmit={addField}>
        <h2 className="font-bold sm:col-span-2">Add Field / प्लॉट जोड़ें</h2>
        <Select id="field-farm" label="Khet / Farm *" required value={fieldForm.farmId} onChange={e => setFieldForm({ ...fieldForm, farmId: e.target.value })}>
          <option value="">Khet chunein / Select farm</option>{(farms || []).map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
        </Select>
        <Field id="field-name" label="Plot ka naam / Field name *" required value={fieldForm.name} onChange={e => setFieldForm({ ...fieldForm, name: e.target.value })} />
        <Field id="field-area" label="Plot ki jagah / Field area" type="number" min="0" step="any" value={fieldForm.area} onChange={e => setFieldForm({ ...fieldForm, area: e.target.value })} />
        <Field id="field-soil" label="Soil type / Mitti ka prakar" value={fieldForm.soilType} onChange={e => setFieldForm({ ...fieldForm, soilType: e.target.value })} />
        <button className="btn sm:col-span-2" type="submit">{t('add')} Field</button>
      </form>
    </main>
  );
}

export function Crops() {
  const { t } = useApp(); const [crops, setCrops] = useState(null); const [fields, setFields] = useState([]); const [q, setQ] = useState(''); const [stageFilter, setStageFilter] = useState(''); const [sort, setSort] = useState('new');
  const [err, setErr] = useState(''); const [form, setForm] = useState({ fieldId: '', cropName: '', variety: '', seedInfo: '', season: 'Rabi', sowingDate: '', expectedHarvestDate: '', stage: 'sowing' });
  const load = useCallback(() => Promise.all([api.get('/crops'), api.get('/fields')]).then(([a, b]) => { setCrops(a.data.items); setFields(b.data.items); }).catch(e => setErr(errMsg(e))), []);
  useEffect(() => { load(); }, [load]);
  const add = async (e) => { e.preventDefault(); setErr(''); try { await api.post('/crops', form); setForm({ fieldId: '', cropName: '', variety: '', seedInfo: '', season: 'Rabi', sowingDate: '', expectedHarvestDate: '', stage: 'sowing' }); load(); } catch (e2) { setErr(errMsg(e2)); } };
  const setStage = async (c, stage) => { try { await api.put(`/crops/${c.id}`, { stage }); load(); } catch (e2) { setErr(errMsg(e2)); } };
  const del = async (id) => { if (!window.confirm('Delete this crop record?')) return; try { await api.delete(`/crops/${id}`); load(); } catch (e2) { setErr(errMsg(e2)); } };
  return (
    <main>
      <PageTitle img="/sections/fasal.svg" imgAlt="Gehu ki fasal" sub="Har crop ek field se juda hota hai. Stage update karte rahein.">{t('crops')}</PageTitle>
      <ErrorBox msg={err} />
      <form className="card grid gap-3 sm:grid-cols-2 mt-3" onSubmit={add}>
        <h2 className="font-bold sm:col-span-2">Register Crop Cycle / फसल दर्ज करें</h2>
        <Select id="crop-field" label="Plot / Field *" required value={form.fieldId} onChange={e => setForm({ ...form, fieldId: e.target.value })}>
          <option value="">Plot chunein / Select field</option>{fields.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
        </Select>
        <Field id="crop-name" label="Crop name / Fasal ka naam *" required value={form.cropName} onChange={e => setForm({ ...form, cropName: e.target.value })} />
        <Field id="crop-variety" label="Kism / Variety" value={form.variety} onChange={e => setForm({ ...form, variety: e.target.value })} />
        <Field id="crop-seed" label="Beej ki jankari / Seed information" value={form.seedInfo} onChange={e => setForm({ ...form, seedInfo: e.target.value })} />
        <Select id="crop-season" label="Mausam / Season" value={form.season} onChange={e => setForm({ ...form, season: e.target.value })}><option>Rabi</option><option>Kharif</option><option>Zaid</option></Select>
        <Select id="crop-stage" label="Abhi ki halat / Current stage" value={form.stage} onChange={e => setForm({ ...form, stage: e.target.value })}>
          {['sowing','germination','vegetative','flowering','fruiting','maturity','harvest-ready'].map(s => <option key={s}>{s}</option>)}
        </Select>
        <Field id="crop-sowing" label="Buwai ki tareekh / Sowing date" type="date" value={form.sowingDate} onChange={e => setForm({ ...form, sowingDate: e.target.value })} />
        <Field id="crop-harvest-date" label="Katai ki andaz tareekh / Expected harvest date" type="date" value={form.expectedHarvestDate} onChange={e => setForm({ ...form, expectedHarvestDate: e.target.value })} />
        <button className="btn sm:col-span-2" type="submit">{t('add')} Crop</button>
      </form>
      <div className="card grid gap-3 sm:grid-cols-3 mt-4">
        <Field id="crop-search" label={`${t('search')} crop`} value={q} onChange={e => setQ(e.target.value)} placeholder="Fasal ka naam likhein" />
        <Select id="crop-stage-filter" label="Halat se chunein / Stage filter" value={stageFilter} onChange={e => setStageFilter(e.target.value)}>
          <option value="">Sab halat / All stages</option>{['sowing','germination','vegetative','flowering','fruiting','maturity','harvest-ready'].map(x => <option key={x}>{x}</option>)}
        </Select>
        <Select id="crop-sort" label="Kram / Sort" value={sort} onChange={e => setSort(e.target.value)}>
          <option value="new">Naya pehle / Newest first</option><option value="name">Naam A-Z / Name A-Z</option><option value="sowing">Buwai tareekh / Sowing date</option>
        </Select>
      </div>
      {crops === null ? <div className="mt-4"><Loading /></div> : crops.length === 0 ? <div className="mt-4"><Empty /></div> : (
        <section className="grid-cards mt-4" aria-label="Your crops">
          {crops.filter(c => (!q || JSON.stringify(c).toLowerCase().includes(q.toLowerCase())) && (!stageFilter || c.stage === stageFilter))
            .sort((a,b) => sort === 'name' ? a.cropName.localeCompare(b.cropName) : sort === 'sowing' ? String(a.sowingDate||'').localeCompare(String(b.sowingDate||'')) : 0)
            .map(c => (
            <article key={c.id} className="card">
              <h2 className="font-bold text-leaf-900">{c.cropName} {c.isDemo && <span className="badge badge-demo">{t('demo')}</span>}</h2>
              <p className="text-sm text-gray-600">{c.variety || ''} · {c.season || ''} · Sowing: {c.sowingDate || '-'}</p>
              <p className="text-sm">Stage: <span className="badge">{c.stage}</span> <span className="badge">{c.status}</span></p>
              <div className="mt-2"><label className="label" htmlFor={`stage-${c.id}`}>Halat badlein / Update stage</label>
                <select id={`stage-${c.id}`} className="input" value={c.stage} onChange={e => setStage(c, e.target.value)}>
                  {['sowing','germination','vegetative','flowering','fruiting','maturity','harvest-ready'].map(s => <option key={s}>{s}</option>)}
                </select></div>
              <div className="flex gap-2 mt-3 flex-wrap">
                <Link className="btn btn-secondary" to={`/history/${c.id}`}>Pichla hisaab / History</Link>
                <button type="button" className="btn btn-danger" onClick={() => del(c.id)}>{t('delete')}</button>
              </div>
            </article>))}
        </section>)}
    </main>
  );
}

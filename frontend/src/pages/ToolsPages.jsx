import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../api.js';
import { useApp } from '../context/AppContext.jsx';
import { PageTitle, Loading, ErrorBox, Empty, Field, Select, inr, ConfirmDialog } from '../components/ui.jsx';
import { STATE_NAMES, districtsOf, normalizeState } from '../indiaLocations.js';

// Rajya -> Jila chunav, sirf dropdown se. Alag search box nahi hai.
export function StateDistrictSelect({ idPrefix, state, district, onChange, lang }) {
  const safeState = normalizeState(state); // purana/galat state naam ho to district 0 nahi dikhega
  const list = districtsOf(safeState);
  const hi = lang === 'hi';
  return (
    <>
      <Select id={`${idPrefix}-state`} label={hi ? 'Rajya / State *' : 'State / Rajya *'} value={safeState}
        onChange={e => onChange({ state: e.target.value, district: '' })}>
        <option value="">{hi ? 'Rajya chunein' : 'Select state'}</option>
        {STATE_NAMES.map(s => <option key={s} value={s}>{s}</option>)}
      </Select>
      <Select id={`${idPrefix}-district`} label={hi ? 'Jila / District *' : 'District / Jila *'} value={list.includes(district) ? district : ''} disabled={!safeState}
        onChange={e => onChange({ state: safeState, district: e.target.value })}>
        <option value="">{safeState ? (hi ? `Jila chunein (${list.length} jile)` : `Select district (${list.length} districts)`) : (hi ? 'Pehle rajya chunein' : 'Select state first')}</option>
        {list.map(d => <option key={d} value={d}>{d}</option>)}
      </Select>
    </>
  );
}

const EXAMPLE_WEIGHTS = [75, 74.6, 71.5, 76, 72.5, 73, 74, 75, 75, 75.5, 71.5, 76, 75, 75.5, 72.5];

export function calcWazan(weightsText, rate) {
  const weights = String(weightsText || '').split(/[\s,;]+/).filter(Boolean).map(Number);
  if (!weights.length || weights.some(w => !Number.isFinite(w) || w <= 0)) return null;
  const totalKg = weights.reduce((s, w) => s + Math.round(w * 1000), 0) / 1000;
  const totalQuintal = Math.round(totalKg / 100 * 1000) / 1000;
  const r = Number(rate);
  return { weights, bagCount: weights.length, totalKg, totalQuintal,
    quintalPart: Math.floor(totalKg / 100), kgPart: Math.round((totalKg % 100) * 1000) / 1000,
    totalMoney: r > 0 ? Math.round(totalQuintal * r * 100) / 100 : null };
}

export function WazanHisaab() {
  const { t, lang } = useApp();
  const [form, setForm] = useState({ cropName: '', buyer: '', date: new Date().toISOString().slice(0, 10), ratePerQuintal: '2500', weights: '' });
  const [items, setItems] = useState(null); const [err, setErr] = useState(''); const [msg, setMsg] = useState('');
  const [confirm, setConfirm] = useState(null); const [printItem, setPrintItem] = useState(null);
  const preview = useMemo(() => calcWazan(form.weights, form.ratePerQuintal), [form.weights, form.ratePerQuintal]);
  const load = useCallback(() => api.get('/wazan').then(r => setItems(r.data.items)).catch(e => setErr(errMsg(e))), []);
  useEffect(() => { load(); }, [load]);
  const save = async (e) => {
    e.preventDefault(); setErr(''); setMsg('');
    if (!preview) { setErr(lang === 'hi' ? 'Sahi wazan likhein, har bori ek line me.' : 'Enter valid weights, one bag per line.'); return; }
    try {
      const r = await api.post('/wazan', { cropName: form.cropName || 'Fasal', buyer: form.buyer, date: form.date,
        ratePerQuintal: Number(form.ratePerQuintal) || undefined, weights: preview.weights });
      setMsg(lang === 'hi' ? `Hisaab save ho gaya: ${r.data.item.bagCount} bori = ${r.data.item.totalKg} kg = ${inr(r.data.item.totalMoney)}. Ab neeche Agla step dabao — Mandi bhav dekho.` : `Saved: ${r.data.item.bagCount} bags = ${r.data.item.totalKg} kg = ${inr(r.data.item.totalMoney)}. Press Next step below.`);
      setForm(f => ({ ...f, weights: '' })); load();
    } catch (e2) { setErr(errMsg(e2)); }
  };
  const del = async () => { try { await api.delete(`/wazan/${confirm.id}`); setConfirm(null); load(); } catch (e2) { setErr(errMsg(e2)); } };
  const doPrint = (item) => { setPrintItem(item); setTimeout(() => window.print(), 150); };
  return (
    <main>
      <PageTitle img="/sections/wazan.svg" imgAlt="Bori aur tarazu se wazan" sub={lang === 'hi' ? 'Bori-bori wazan likho, total kg, quintal aur paisa turant milega. Slip print bhi hogi.' : 'Enter bag weights, get total kg, quintal and money instantly. Print the slip too.'}>
        ⚖️ {t('wazan')}
      </PageTitle>
      <ErrorBox msg={err} />
      {msg && <p role="status" className="card" style={{ background: '#eef7e6' }}>✅ {msg}</p>}
      <ol className="step-guide card mt-3" aria-label="Wazan hisaab step by step">
        <li>{lang === 'hi' ? 'Har bori ka wazan ek line me likho' : 'Write each bag weight on one line'}</li>
        <li>{lang === 'hi' ? 'Rate ₹ per quintal likho — total kg, quintal aur paisa turant dikhega' : 'Enter rate per quintal — total shows instantly'}</li>
        <li>{lang === 'hi' ? 'Hisaab Save Karein dabao, fir neeche Agla step' : 'Press Save, then Next step below'}</li>
      </ol>
      <form className="card grid gap-3 sm:grid-cols-2 mt-3" onSubmit={save}>
        <h2 className="font-bold sm:col-span-2">{lang === 'hi' ? 'Naya Hisaab / New Calculation' : 'New Calculation / Naya Hisaab'}</h2>
        <Field id="wazan-crop" label={lang === 'hi' ? 'Fasal ka naam (Gehu, Dhan...)' : 'Crop name (Wheat, Paddy...)'} value={form.cropName} onChange={e => setForm({ ...form, cropName: e.target.value })} />
        <Field id="wazan-buyer" label={lang === 'hi' ? 'Kharidne wala / Mandi' : 'Buyer / Mandi'} value={form.buyer} onChange={e => setForm({ ...form, buyer: e.target.value })} />
        <Field id="wazan-date" label={lang === 'hi' ? 'Tareekh' : 'Date'} type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
        <Field id="wazan-rate" label={lang === 'hi' ? 'Rate (₹ per quintal)' : 'Rate (₹ per quintal)'} type="number" min="0" step="any" value={form.ratePerQuintal} onChange={e => setForm({ ...form, ratePerQuintal: e.target.value })} />
        <div className="sm:col-span-2">
          <label className="label" htmlFor="wazan-weights">{lang === 'hi' ? 'Har bori ka wazan kg me, ek line me ek bori *' : 'Weight of each bag in kg, one bag per line *'}</label>
          <textarea id="wazan-weights" className="input" rows={6} value={form.weights} placeholder={'75.000\n74.600\n71.500'}
            onChange={e => setForm({ ...form, weights: e.target.value })} />
          <button type="button" className="btn btn-secondary mt-2" onClick={() => setForm(f => ({ ...f, weights: EXAMPLE_WEIGHTS.join('\n') }))}>
            {lang === 'hi' ? 'Example bharo (15 bori)' : 'Fill example (15 bags)'}
          </button>
        </div>
        {preview && (
          <section className="sm:col-span-2 card" style={{ background: '#eef7e6' }} aria-live="polite">
            <h3 className="font-bold">{lang === 'hi' ? 'Hisaab' : 'Calculation'}</h3>
            <p>{lang === 'hi' ? 'Bori' : 'Bags'}: <strong>{preview.bagCount}</strong> · Total: <strong>{preview.totalKg} kg</strong> = <strong>{preview.quintalPart} quintal {preview.kgPart} kg</strong> ({preview.totalQuintal} quintal)</p>
            {preview.totalMoney !== null && <p className="text-xl font-extrabold mt-1">{lang === 'hi' ? 'Paisa' : 'Money'}: {inr(preview.totalMoney)} <span className="text-sm font-normal">@ {inr(form.ratePerQuintal)}/quintal</span></p>}
          </section>)}
        <button className="btn sm:col-span-2" type="submit">{lang === 'hi' ? 'Hisaab Save Karein' : 'Save Calculation'}</button>
      </form>

      <section className="mt-4" aria-label="Saved wazan records">
        <h2 className="font-bold text-lg mb-2">{lang === 'hi' ? 'Purane Hisaab' : 'Saved Records'}</h2>
        {items === null ? <Loading /> : items.length === 0 ? <Empty /> : (
          <div className="grid-cards">
            {items.map(r => (
              <article key={r.id} className="card">
                <h3 className="font-bold text-leaf-900">{r.cropName} — {String(r.date).slice(0, 10)}</h3>
                <p className="text-sm text-gray-600">{r.buyer || '-'} · {r.bagCount} {lang === 'hi' ? 'bori' : 'bags'}</p>
                <p className="mt-1"><strong>{r.totalKg} kg</strong> = {r.quintalPart} quintal {r.kgPart} kg</p>
                {r.totalMoney !== null && r.totalMoney !== undefined && <p className="font-extrabold">{inr(r.totalMoney)} <span className="text-sm font-normal">@ {inr(r.ratePerQuintal)}/quintal</span></p>}
                <p className="text-xs text-gray-500 mt-1">{(r.weights || []).join(', ')}</p>
                <div className="flex gap-2 mt-3 flex-wrap">
                  <button type="button" className="btn btn-secondary" onClick={() => doPrint(r)}>🖨️ {lang === 'hi' ? 'Slip Print' : 'Print Slip'}</button>
                  <button type="button" className="btn btn-danger" onClick={() => setConfirm(r)}>{t('delete')}</button>
                </div>
              </article>))}
          </div>)}
      </section>
      {printItem && (
        <section className="print-area card mt-4" aria-label="Wazan slip">
          <h2 className="font-bold text-lg">🌱 AgroSetu AI — Wazan Hisaab Slip</h2>
          <p>{printItem.cropName} · {String(printItem.date).slice(0, 10)} · {printItem.buyer || ''}</p>
          <ol className="mt-2 text-sm">{(printItem.weights || []).map((w, i) => <li key={i}>{i + 1}. {Number(w).toFixed(3)} kg</li>)}</ol>
          <p className="mt-2 font-bold">Total: {printItem.totalKg} kg = {printItem.quintalPart} quintal {printItem.kgPart} kg</p>
          {printItem.totalMoney !== null && printItem.totalMoney !== undefined && <p className="font-extrabold">Paisa: {inr(printItem.totalMoney)} @ {inr(printItem.ratePerQuintal)}/quintal</p>}
        </section>)}
      <ConfirmDialog open={!!confirm} title={lang === 'hi' ? 'Hisaab hataye?' : 'Delete this record?'}
        message={lang === 'hi' ? 'Ye wazan hisaab hamesha ke liye hat jayega.' : 'This weight record will be deleted permanently.'}
        confirmLabel={t('confirmDelete')} cancelLabel={t('cancel')} onConfirm={del} onCancel={() => setConfirm(null)} />
    </main>
  );
}

export function FasalCalendar() {
  const { t, lang } = useApp();
  const [items, setItems] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { api.get('/crop-calendar').then(r => setItems(r.data.items)).catch(e => setErr(errMsg(e))); }, []);
  return (
    <main>
      <PageTitle img="/sections/calendar.svg" imgAlt="Fasal calendar" sub={lang === 'hi' ? 'Buwai se katai tak — fasal kitne din ki hui, aage kya stage hai, katai me kitne din bache.' : 'From sowing to harvest — crop age, next stage, days left for harvest.'}>
        📅 {t('calendar')}
      </PageTitle>
      <ErrorBox msg={err} />
      {items === null ? <Loading /> : items.length === 0 ? (
        <div className="card"><p>{lang === 'hi' ? 'Abhi koi fasal nahi hai. Pehle fasal jodein, buwai ki date ke saath.' : 'No crop yet. Add a crop with sowing date first.'}</p>
          <Link className="btn mt-3" to="/crops">{lang === 'hi' ? 'Fasal Jodein' : 'Add Crop'}</Link></div>
      ) : (
        <section className="grid-cards" aria-label="Crop calendar">
          {items.map(c => (
            <article key={c.cropId} className="card">
              <h2 className="font-bold text-leaf-900">🌱 {c.cropName} {c.variety && <span className="text-sm font-normal">({c.variety})</span>}</h2>
              <p className="text-sm text-gray-600">{c.season} · {lang === 'hi' ? 'Buwai' : 'Sowing'}: {c.sowingDate ? String(c.sowingDate).slice(0, 10) : '-'} · {lang === 'hi' ? 'Katai andaz' : 'Harvest expected'}: {c.expectedHarvestDate ? String(c.expectedHarvestDate).slice(0, 10) : '-'}</p>
              <div className="flex gap-2 flex-wrap mt-2">
                <span className="badge">{lang === 'hi' ? c.stageHindi : c.stage}</span>
                {c.nextStage && <span className="badge">→ {lang === 'hi' ? c.nextStageHindi : c.nextStage}</span>}
                {c.daysCompleted !== null && c.daysCompleted >= 0 && <span className="badge badge-demo">{c.daysCompleted} {lang === 'hi' ? 'din ki fasal' : 'days old'}</span>}
                {c.daysToHarvest !== null && c.daysToHarvest >= 0 && <span className="badge badge-warn">{lang === 'hi' ? `Katai me ${c.daysToHarvest} din` : `${c.daysToHarvest} days to harvest`}</span>}
              </div>
              {c.progressPercent !== null && (
                <div className="mt-3">
                  <div className="strength-track" role="progressbar" aria-valuenow={c.progressPercent} aria-valuemin={0} aria-valuemax={100} aria-label={`${c.cropName} progress`}>
                    <div className="strength-bar" style={{ width: `${c.progressPercent}%`, background: '#3d7f21' }} />
                  </div>
                  <p className="text-xs text-gray-600 mt-1">{c.progressPercent}% {lang === 'hi' ? 'samay pura' : 'time complete'}</p>
                </div>)}
              <p className="text-sm mt-2">💡 {c.reminder}</p>
              <p className="text-xs text-gray-500 mt-1">{c.note}</p>
            </article>))}
        </section>)}
    </main>
  );
}

// --- Aaj Spray Karein ya Nahi? Mausam dekh kar bada faisla ---
export function SprayAdvice() {
  const { lang } = useApp(); const hi = lang === 'hi';
  const [farms, setFarms] = useState([]); const [farmId, setFarmId] = useState('');
  const [advice, setAdvice] = useState(null); const [live, setLive] = useState(false);
  const [farmName, setFarmName] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [needsLocation, setNeedsLocation] = useState(false); const [weatherUnavailable, setWeatherUnavailable] = useState(false); const [weatherMsg, setWeatherMsg] = useState('');
  const load = useCallback(async (id) => {
    setBusy(true); setErr('');
    try {
      const r = await api.get('/spray-advice', { params: id ? { farmId: id } : {} });
      setAdvice(r.data.advice || null); setLive(!!r.data.live); setFarmName(r.data.farmName || '');
      setNeedsLocation(!!r.data.needsLocation); setWeatherUnavailable(!!r.data.weatherUnavailable); setWeatherMsg(r.data.message || '');
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  }, []);
  useEffect(() => {
    api.get('/farms').then(r => setFarms(r.data.items || [])).catch(() => {});
    load('');
  }, [load]);
  const demo = async (scenario) => {
    setBusy(true); setErr('');
    try { const r = await api.post('/spray-advice/check', { scenario }); setAdvice(r.data.advice); setLive(false); setFarmName(''); setNeedsLocation(false); setWeatherUnavailable(false); setWeatherMsg(''); }
    catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  const w = advice?.weather || {};
  return (
    <main className="spray-page">
      <PageTitle img="/sections/spray.svg" imgAlt="Fasal par spray" sub={hi ? 'Mausam dekh kar bada faisla: aaj dawa spray karein ya ruk jayein. Paisa aur fasal dono bachega.' : 'Weather-based decision: spray today or wait. Saves money and crop.'}>
        {hi ? '💨 Aaj Spray Karein ya Nahi?' : '💨 Spray Today or Not?'}
      </PageTitle>
      <ErrorBox msg={err} />
      <div className="card grid gap-3 sm:grid-cols-2 mt-3">
        <Select id="spray-farm" label={hi ? 'Khet chunein' : 'Select farm'} value={farmId}
          onChange={e => { setFarmId(e.target.value); load(e.target.value); }}>
          <option value="">{hi ? 'Mera pehla location wala khet' : 'My first farm with location'}</option>
          {farms.map(f => <option key={f.id} value={f.id}>{f.name}{f.district ? ` — ${f.district}` : ''}</option>)}
        </Select>
        <div className="flex items-end"><button className="btn w-full" type="button" disabled={busy} onClick={() => load(farmId)}>
          {busy ? (hi ? 'Mausam dekh rahe hain…' : 'Checking weather…') : (hi ? '🔄 Aaj ka mausam fir dekhein' : '🔄 Check today’s weather again')}
        </button></div>
      </div>
      {!advice && busy ? <div className="mt-4"><Loading /></div> : !advice ? (
        <section className="card mt-4 spray-location-card" aria-label={hi ? 'Location chahiye' : 'Location needed'}>
          <p className="spray-location-icon" aria-hidden="true">📍</p>
          <h2>{needsLocation ? (hi ? 'Khet ki location dalo, asli tapman dikhega' : 'Add farm location to see real temperature') : (hi ? 'Asli mausam abhi nahi mil raha' : 'Live weather is not available right now')}</h2>
          <p>{weatherMsg || (hi ? 'Manmani tapman nahi dikhayenge.' : 'No made-up temperature will be shown.')}</p>
          <Link className="btn" to="/farms">{hi ? 'Khet ki location dalne jayein ›' : 'Add farm location ›'}</Link>
          <p className="text-sm text-gray-600 mt-2">{hi ? 'Example dekhna ho to neeche DEMO button dabayein, demo par DEMO saaf likha hoga.' : 'For an example, tap a DEMO button below; demo is clearly labelled.'}</p>
        </section>
      ) : (
        <>
          <section className={'spray-decision ' + (advice.canSpray ? 'spray-yes' : 'spray-no')} aria-label={hi ? 'Spray ka faisla' : 'Spray decision'}>
            <p className="spray-decision-icon" aria-hidden="true">{advice.canSpray ? '✅' : '✋'}</p>
            <h2>{hi ? advice.title : advice.titleEn}</h2>
            <p className="spray-best-time">🕐 {hi ? 'Sahi samay: ' : 'Best time: '}<strong>{hi ? advice.bestTime : advice.bestTimeEn}</strong></p>
            <p className="spray-source">
              {live && !advice.isDemo
                ? <><span className="weather-live-badge">🟢 LIVE</span> {hi ? `Asli LIVE mausam${farmName ? ' — ' + farmName : ''}` : `Live weather${farmName ? ' — ' + farmName : ''}`}</>
                : <><span className="badge badge-demo">DEMO</span> {hi ? 'Demo mausam hai — ye asli tapman nahi hai. Khet ki location doge to asli LIVE mausam milega.' : 'Demo weather — this is not the real temperature. Add farm location for live weather.'}</>}
            </p>
          </section>
          <section className="card mt-4" aria-label={hi ? 'Aaj ka mausam' : 'Today weather'}>
            <h2 className="font-bold mb-2">{hi ? '🌦️ Aaj ka mausam' : '🌦️ Today’s weather'}</h2>
            <div className="spray-temperature-main">
              <p className="spray-temperature">{w.temperature != null ? Math.round(w.temperature) + '°C' : '-'}</p>
              <p>{hi ? 'Abhi ka tapman' : 'Temperature now'} {live && !advice.isDemo ? <span className="weather-live-badge">🟢 LIVE</span> : <span className="badge badge-demo">DEMO</span>}</p>
              <p className="spray-temperature-range">
                {w.minTemp != null && w.maxTemp != null
                  ? (hi ? `Aaj kam se kam ${Math.round(w.minTemp)}°C · zyada se zyada ${Math.round(w.maxTemp)}°C` : `Today min ${Math.round(w.minTemp)}°C · max ${Math.round(w.maxTemp)}°C`)
                  : (hi ? 'Aaj ka min/max tapman nahi mila' : 'Today min/max temperature not available')}
                {w.apparentTemperature != null && (hi ? ` · Mehsoos hoga ${Math.round(w.apparentTemperature)}°C` : ` · Feels like ${Math.round(w.apparentTemperature)}°C`)}
              </p>
            </div>
            <div className="spray-weather-grid">
              <div><span>💧</span><strong>{w.humidity != null ? Math.round(w.humidity) + '%' : '-'}</strong><small>{hi ? 'Nami' : 'Humidity'}</small></div>
              <div><span>🌧️</span><strong>{w.rainChance != null ? Math.round(w.rainChance) + '%' : '-'}</strong><small>{hi ? 'Baarish ka chance' : 'Rain chance'}</small></div>
              <div><span>🌧️</span><strong>{w.forecastRain ?? 0} mm</strong><small>{hi ? 'Baarish ka andaz' : 'Rain expected'}</small></div>
              <div><span>💨</span><strong>{w.windSpeed != null ? Math.round(w.windSpeed) + ' km/h' : '-'}</strong><small>{hi ? 'Hawa ki speed' : 'Wind speed'}</small></div>
            </div>
          </section>
          <section className="card mt-4">
            <h2 className="font-bold mb-2">{hi ? '🤔 Kyu? Wajah samjhein' : '🤔 Why? Understand the reason'}</h2>
            <ul className="spray-reasons">{(hi ? advice.reasons : advice.reasonsEn).map((r, i) => <li key={i}>{r}</li>)}</ul>
          </section>
          <section className="card mt-4 spray-safety">
            <h2 className="font-bold mb-2">{hi ? '🛡️ Suraksha — ye zarur karein' : '🛡️ Safety — must do'}</h2>
            <ul className="spray-reasons">{(hi ? advice.safety : advice.safetyEn).map((r, i) => <li key={i}>{r}</li>)}</ul>
            <p className="text-sm text-gray-600 mt-2">{advice.note}</p>
          </section>
        </>)}
      <section className="card mt-4">
        <h2 className="font-bold mb-2">{hi ? '🎬 Demo me dikhayein — teen din ka example' : '🎬 Demo examples — three kinds of days'}</h2>
        <div className="spray-demo-buttons">
          <button className="btn btn-secondary" type="button" disabled={busy} onClick={() => demo('sahi-din')}>☀️ {hi ? 'Sahi din (demo)' : 'Good day (demo)'}</button>
          <button className="btn btn-secondary" type="button" disabled={busy} onClick={() => demo('baarish')}>🌧️ {hi ? 'Baarish wala din (demo)' : 'Rainy day (demo)'}</button>
          <button className="btn btn-secondary" type="button" disabled={busy} onClick={() => demo('tez-hawa')}>💨 {hi ? 'Tez hawa wala din (demo)' : 'Windy day (demo)'}</button>
        </div>
      </section>
    </main>
  );
}

// --- Aaj Paani Dein ya Nahi? Sinchai salah ---
export function SinchaiAdvice() {
  const { lang } = useApp(); const hi = lang === 'hi';
  const [farms, setFarms] = useState([]); const [farmId, setFarmId] = useState('');
  const [advice, setAdvice] = useState(null); const [live, setLive] = useState(false);
  const [farmName, setFarmName] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [needsLocation, setNeedsLocation] = useState(false); const [weatherMsg, setWeatherMsg] = useState('');
  const load = useCallback(async (id) => {
    setBusy(true); setErr('');
    try {
      const r = await api.get('/irrigation-advice', { params: id ? { farmId: id } : {} });
      setAdvice(r.data.advice || null); setLive(!!r.data.live); setFarmName(r.data.farmName || '');
      setNeedsLocation(!!r.data.needsLocation); setWeatherMsg(r.data.message || '');
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  }, []);
  useEffect(() => {
    api.get('/farms').then(r => setFarms(r.data.items || [])).catch(() => {});
    load('');
  }, [load]);
  const demo = async (scenario) => {
    setBusy(true); setErr('');
    try { const r = await api.post('/irrigation-advice/check', { scenario }); setAdvice(r.data.advice); setLive(false); setFarmName(''); setNeedsLocation(false); setWeatherMsg(''); }
    catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  const w = advice?.weather || {};
  return (
    <main className="spray-page">
      <PageTitle img="/sections/mausam.svg" imgAlt="Khet me paani" sub={hi ? 'Mitti ki nami aur baarish ka andaz dekh kar bada faisla: aaj paani dein ya ruk jayein. Bijli, diesel aur paani teeno bachega.' : 'Soil moisture and rain forecast based decision: irrigate today or wait. Saves electricity, diesel and water.'}>
        {hi ? '💧 Aaj Paani Dein ya Nahi?' : '💧 Irrigate Today or Not?'}
      </PageTitle>
      <ErrorBox msg={err} />
      <div className="card grid gap-3 sm:grid-cols-2 mt-3">
        <Select id="sinchai-farm" label={hi ? 'Khet chunein' : 'Select farm'} value={farmId}
          onChange={e => { setFarmId(e.target.value); load(e.target.value); }}>
          <option value="">{hi ? 'Mera pehla location wala khet' : 'My first farm with location'}</option>
          {farms.map(f => <option key={f.id} value={f.id}>{f.name}{f.district ? ` — ${f.district}` : ''}</option>)}
        </Select>
        <div className="flex items-end"><button className="btn w-full" type="button" disabled={busy} onClick={() => load(farmId)}>
          {busy ? (hi ? 'Mausam dekh rahe hain…' : 'Checking weather…') : (hi ? '🔄 Aaj ka mausam fir dekhein' : '🔄 Check today’s weather again')}
        </button></div>
      </div>
      {!advice && busy ? <div className="mt-4"><Loading /></div> : !advice ? (
        <section className="card mt-4 spray-location-card" aria-label={hi ? 'Location chahiye' : 'Location needed'}>
          <p className="spray-location-icon" aria-hidden="true">📍</p>
          <h2>{needsLocation ? (hi ? 'Khet ki location dalo, asli mausam se salah milegi' : 'Add farm location for advice from live weather') : (hi ? 'Asli mausam abhi nahi mil raha' : 'Live weather is not available right now')}</h2>
          <p>{weatherMsg || (hi ? 'Manmani salah nahi denge.' : 'No made-up advice will be given.')}</p>
          <Link className="btn" to="/farms">{hi ? 'Khet ki location dalne jayein ›' : 'Add farm location ›'}</Link>
          <p className="text-sm text-gray-600 mt-2">{hi ? 'Mitti ki nami Mitti-Mausam page par bhar dein, salah aur sahi hogi. Example ke liye neeche DEMO button dabayein.' : 'Add soil moisture on the Soil-Weather page for better advice. For an example, tap a DEMO button below.'}</p>
        </section>
      ) : (
        <>
          <section className={'spray-decision ' + (advice.shouldIrrigate ? 'spray-yes' : 'spray-no')} aria-label={hi ? 'Paani ka faisla' : 'Irrigation decision'}>
            <p className="spray-decision-icon" aria-hidden="true">{advice.shouldIrrigate ? '💧' : advice.decision === 'check-karein' ? '🤲' : '✋'}</p>
            <h2>{hi ? advice.title : advice.titleEn}</h2>
            <p className="spray-best-time">🕐 {hi ? 'Sahi samay: ' : 'Best time: '}<strong>{hi ? advice.bestTime : advice.bestTimeEn}</strong></p>
            <p className="spray-source">
              {live && !advice.isDemo
                ? <><span className="weather-live-badge">🟢 LIVE</span> {hi ? `Asli LIVE mausam${farmName ? ' — ' + farmName : ''}` : `Live weather${farmName ? ' — ' + farmName : ''}`}</>
                : <><span className="badge badge-demo">DEMO</span> {hi ? 'Demo mausam hai — ye asli tapman nahi hai. Khet ki location doge to asli LIVE mausam milega.' : 'Demo weather — this is not the real temperature. Add farm location for live weather.'}</>}
            </p>
          </section>
          <section className="card mt-4" aria-label={hi ? 'Mitti aur mausam' : 'Soil and weather'}>
            <h2 className="font-bold mb-2">{hi ? '🌦️ Mitti aur mausam' : '🌦️ Soil and weather'}</h2>
            <div className="spray-weather-grid">
              <div><span>🟤</span><strong>{advice.soilMoisture != null ? Math.round(advice.soilMoisture) + '%' : '-'}</strong><small>{hi ? 'Mitti ki nami' : 'Soil moisture'}</small></div>
              <div><span>🌡️</span><strong>{w.temperature != null ? Math.round(w.temperature) + '°C' : '-'}</strong><small>{hi ? 'Tapman' : 'Temperature'}</small></div>
              <div><span>🌧️</span><strong>{w.rainChance != null ? Math.round(w.rainChance) + '%' : '-'}</strong><small>{hi ? 'Baarish ka chance' : 'Rain chance'}</small></div>
              <div><span>🌧️</span><strong>{w.forecastRain ?? 0} mm</strong><small>{hi ? 'Baarish ka andaz' : 'Rain expected'}</small></div>
            </div>
          </section>
          <section className="card mt-4">
            <h2 className="font-bold mb-2">{hi ? '🤔 Kyu? Wajah samjhein' : '🤔 Why? Understand the reason'}</h2>
            <ul className="spray-reasons">{(hi ? advice.reasons : advice.reasonsEn).map((r, i) => <li key={i}>{r}</li>)}</ul>
          </section>
          <section className="card mt-4 spray-safety">
            <h2 className="font-bold mb-2">{hi ? '💡 Kaam ki baatein' : '💡 Useful tips'}</h2>
            <ul className="spray-reasons">{(hi ? advice.tips : advice.tipsEn).map((r, i) => <li key={i}>{r}</li>)}</ul>
            <p className="text-sm text-gray-600 mt-2">{advice.note}</p>
          </section>
        </>)}
      <section className="card mt-4">
        <h2 className="font-bold mb-2">{hi ? '🎬 Demo me dikhayein — teen haal ka example' : '🎬 Demo examples — three situations'}</h2>
        <div className="spray-demo-buttons">
          <button className="btn btn-secondary" type="button" disabled={busy} onClick={() => demo('sookhi-mitti')}>☀️ {hi ? 'Sookhi mitti (demo)' : 'Dry soil (demo)'}</button>
          <button className="btn btn-secondary" type="button" disabled={busy} onClick={() => demo('baarish-ane-wali')}>🌧️ {hi ? 'Baarish ane wali (demo)' : 'Rain coming (demo)'}</button>
          <button className="btn btn-secondary" type="button" disabled={busy} onClick={() => demo('geeli-mitti')}>💦 {hi ? 'Geeli mitti (demo)' : 'Wet soil (demo)'}</button>
        </div>
      </section>
    </main>
  );
}

// --- Beej Hisaab: beej kitna lagega ---
export function BeejHisaab() {
  const { lang } = useApp(); const hi = lang === 'hi';
  const [crop, setCrop] = useState('gehu'); const [area, setArea] = useState('1'); const [unit, setUnit] = useState('acre');
  const [result, setResult] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const calc = async () => {
    setBusy(true); setErr('');
    try { const r = await api.post('/seed-calc', { crop, area: Number(area), unit }); setResult(r.data.result); }
    catch (e) { setErr(errMsg(e)); setResult(null); } finally { setBusy(false); }
  };
  return (
    <main className="spray-page">
      <PageTitle img="/sections/fasal.svg" imgAlt="Beej" sub={hi ? 'Fasal aur khet ka size batao, beej kitna lagega simple hisaab milega.' : 'Tell crop and farm size, get a simple seed quantity estimate.'}>
        {hi ? '🌱 Beej Hisaab — Beej Kitna Lagega?' : '🌱 Seed Calculator — How Much Seed?'}
      </PageTitle>
      <ErrorBox msg={err} />
      <div className="card grid gap-3 sm:grid-cols-3 mt-3">
        <Select id="beej-crop" label={hi ? 'Fasal chunein' : 'Select crop'} value={crop} onChange={e => setCrop(e.target.value)}>
          <option value="gehu">{hi ? 'Gehu' : 'Wheat'}</option><option value="dhan">{hi ? 'Dhan (nursery)' : 'Paddy (nursery)'}</option>
          <option value="makka">{hi ? 'Makka' : 'Maize'}</option><option value="soyabean">Soyabean</option>
          <option value="sarso">{hi ? 'Sarso' : 'Mustard'}</option><option value="chana">{hi ? 'Chana' : 'Chickpea'}</option>
          <option value="arhar">Arhar</option><option value="moong">Moong</option>
        </Select>
        <Field id="beej-area" label={hi ? 'Khet ka size' : 'Farm size'} type="number" min="0" step="0.1" value={area} onChange={e => setArea(e.target.value)} />
        <Select id="beej-unit" label={hi ? 'Size kis me hai?' : 'Unit'} value={unit} onChange={e => setUnit(e.target.value)}>
          <option value="acre">Acre</option><option value="hectare">Hectare</option><option value="bigha">{hi ? 'Bigha (andaz)' : 'Bigha (approx)'}</option>
        </Select>
      </div>
      <button className="btn w-full mt-3" type="button" disabled={busy} onClick={calc}>
        {busy ? (hi ? 'Hisaab ho raha hai…' : 'Calculating…') : (hi ? '🌱 Beej ka hisaab karo' : '🌱 Calculate seed')}
      </button>
      {result && (
        <section className="card mt-4" aria-label={hi ? 'Beej hisaab result' : 'Seed result'}>
          <h2 className="font-bold">{hi ? result.cropHi : result.cropEn} — {result.area} {result.unit} ({result.acres} acre)</h2>
          <p className="text-2xl font-bold mt-2">🌱 {result.totalKg} kg {hi ? 'beej lagega (andaz)' : 'seed needed (approx)'}</p>
          <p>{hi ? `Aam rate: ${result.kgPerAcre} kg per acre · Kul: ${result.totalQuintal} quintal` : `General rate: ${result.kgPerAcre} kg per acre · Total: ${result.totalQuintal} quintal`}</p>
          <p className="mt-2"><span className="badge badge-demo">DEMO</span> {result.source}</p>
          <p className="text-sm text-gray-600 mt-2">{result.note}</p>
        </section>)}
    </main>
  );
}

// --- Paudha Hisaab: kul paudhe kitne lagenge ---
export function PaudhaHisaab() {
  const { lang } = useApp(); const hi = lang === 'hi';
  const [area, setArea] = useState('1'); const [unit, setUnit] = useState('acre');
  const [row, setRow] = useState('60'); const [plant, setPlant] = useState('20');
  const [result, setResult] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const calc = async () => {
    setBusy(true); setErr('');
    try { const r = await api.post('/plant-calc', { area: Number(area), unit, rowSpacingCm: Number(row), plantSpacingCm: Number(plant) }); setResult(r.data.result); }
    catch (e) { setErr(errMsg(e)); setResult(null); } finally { setBusy(false); }
  };
  return (
    <main className="spray-page">
      <PageTitle img="/sections/fasal.svg" imgAlt="Paudhe" sub={hi ? 'Khet ka size aur paudho ki doori batao, kul paudhe kitne lagenge simple hisaab milega.' : 'Tell farm size and plant spacing, get a simple total plant estimate.'}>
        {hi ? '🌿 Paudha Hisaab — Kul Paudhe Kitne?' : '🌿 Plant Calculator — How Many Plants?'}
      </PageTitle>
      <ErrorBox msg={err} />
      <ol className="step-guide card mt-3" aria-label="Paudha hisaab step by step">
        <li>{hi ? 'Khet ka size likho (acre / hectare / bigha)' : 'Enter farm size (acre / hectare / bigha)'}</li>
        <li>{hi ? 'Do line ke beech ki doori cm me likho' : 'Enter distance between two rows in cm'}</li>
        <li>{hi ? 'Ek line me do paudho ke beech ki doori cm me likho' : 'Enter distance between two plants in a row in cm'}</li>
      </ol>
      <div className="card grid gap-3 sm:grid-cols-2 mt-3">
        <Field id="paudha-area" label={hi ? 'Khet ka size' : 'Farm size'} type="number" min="0" step="0.1" value={area} onChange={e => setArea(e.target.value)} />
        <Select id="paudha-unit" label={hi ? 'Size kis me hai?' : 'Unit'} value={unit} onChange={e => setUnit(e.target.value)}>
          <option value="acre">Acre</option><option value="hectare">Hectare</option><option value="bigha">{hi ? 'Bigha (andaz)' : 'Bigha (approx)'}</option>
        </Select>
        <Field id="paudha-row" label={hi ? 'Line se line ki doori (cm)' : 'Row to row distance (cm)'} type="number" min="5" max="1000" step="1" value={row} onChange={e => setRow(e.target.value)} />
        <Field id="paudha-plant" label={hi ? 'Paudhe se paudhe ki doori (cm)' : 'Plant to plant distance (cm)'} type="number" min="5" max="1000" step="1" value={plant} onChange={e => setPlant(e.target.value)} />
      </div>
      <button className="btn w-full mt-3" type="button" disabled={busy} onClick={calc}>
        {busy ? (hi ? 'Hisaab ho raha hai…' : 'Calculating…') : (hi ? '🌿 Paudho ka hisaab karo' : '🌿 Calculate plants')}
      </button>
      {result && (
        <section className="card mt-4" aria-label={hi ? 'Paudha hisaab result' : 'Plant result'}>
          <h2 className="font-bold">{result.area} {result.unit} ({result.acres} acre) · {hi ? 'Doori' : 'Spacing'} {result.rowSpacingCm} cm × {result.plantSpacingCm} cm</h2>
          <p className="text-2xl font-bold mt-2">🌿 {result.totalPlants.toLocaleString('en-IN')} {hi ? 'paudhe lagenge (andaz)' : 'plants needed (approx)'}</p>
          <p>{hi ? `Per acre: ${result.plantsPerAcre.toLocaleString('en-IN')} paudhe · 5% extra ke saath: ${result.withExtra.toLocaleString('en-IN')} paudhe rakhein (khali jagah bharne ke liye)` : `Per acre: ${result.plantsPerAcre.toLocaleString('en-IN')} plants · With 5% extra: keep ${result.withExtra.toLocaleString('en-IN')} plants (for gap filling)`}</p>
          <p className="mt-2"><span className="badge badge-demo">DEMO</span> {result.source}</p>
          <p className="text-sm text-gray-600 mt-2">{result.note}</p>
        </section>)}
    </main>
  );
}

// --- Khet Naap Hisaab: lambai x chaudi se acre ---
export function KhetNaap() {
  const { lang } = useApp(); const hi = lang === 'hi';
  const [length, setLength] = useState('200'); const [width, setWidth] = useState('100'); const [unit, setUnit] = useState('feet');
  const [result, setResult] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const calc = async () => {
    setBusy(true); setErr('');
    try { const r = await api.post('/land-calc', { length: Number(length), width: Number(width), unit }); setResult(r.data.result); }
    catch (e) { setErr(errMsg(e)); setResult(null); } finally { setBusy(false); }
  };
  return (
    <main className="spray-page">
      <PageTitle img="/sections/fasal.svg" imgAlt="Khet naap" sub={hi ? 'Khet ki lambai aur chaudi batao, acre, hectare aur bigha me size milega.' : 'Enter length and width, get size in acre, hectare and bigha.'}>
        {hi ? '📐 Khet Naap Hisaab — Khet Kitna Bada?' : '📐 Land Measure — How Big Is My Farm?'}
      </PageTitle>
      <ErrorBox msg={err} />
      <ol className="step-guide card mt-3" aria-label="Khet naap step by step">
        <li>{hi ? 'Khet ki lambai likho' : 'Enter farm length'}</li>
        <li>{hi ? 'Khet ki chaudi likho' : 'Enter farm width'}</li>
        <li>{hi ? 'Feet hai ya meter, chuno' : 'Choose feet or meter'}</li>
      </ol>
      <div className="card grid gap-3 sm:grid-cols-2 mt-3">
        <Field id="naap-length" label={hi ? 'Lambai' : 'Length'} type="number" min="0" step="1" value={length} onChange={e => setLength(e.target.value)} />
        <Field id="naap-width" label={hi ? 'Chaudi' : 'Width'} type="number" min="0" step="1" value={width} onChange={e => setWidth(e.target.value)} />
        <Select id="naap-unit" label={hi ? 'Naap kis me hai?' : 'Unit'} value={unit} onChange={e => setUnit(e.target.value)}>
          <option value="feet">Feet</option><option value="meter">Meter</option>
        </Select>
      </div>
      <button className="btn w-full mt-3" type="button" disabled={busy} onClick={calc}>
        {busy ? (hi ? 'Hisaab ho raha hai…' : 'Calculating…') : (hi ? '📐 Khet ka naap karo' : '📐 Measure my farm')}
      </button>
      {result && (
        <section className="card mt-4" aria-label={hi ? 'Khet naap result' : 'Land result'}>
          <h2 className="font-bold">{result.length} × {result.width} {result.unit} = {result.sqFt.toLocaleString('en-IN')} sq ft</h2>
          <p className="text-2xl font-bold mt-2">📐 {result.acres} acre (andaz)</p>
          <p>{hi ? `Hectare: ${result.hectares} · Bigha (andaz): ${result.bigha} · Varg meter: ${result.sqMeter}` : `Hectares: ${result.hectares} · Bigha (approx): ${result.bigha} · Sq meter: ${result.sqMeter}`}</p>
          <p className="mt-2"><span className="badge badge-demo">DEMO</span> {result.source}</p>
          <p className="text-sm text-gray-600 mt-2">{result.note}</p>
        </section>)}
    </main>
  );
}

// --- Upaj Andaz Hisaab: kul upaj aur paisa andaz ---
export function UpajHisaab() {
  const { lang } = useApp(); const hi = lang === 'hi';
  const [area, setArea] = useState('1'); const [unit, setUnit] = useState('acre');
  const [perAcre, setPerAcre] = useState('15'); const [rate, setRate] = useState('2500');
  const [result, setResult] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const calc = async () => {
    setBusy(true); setErr('');
    try { const r = await api.post('/yield-calc', { area: Number(area), unit, quintalPerAcre: Number(perAcre), ratePerQuintal: rate === '' ? undefined : Number(rate) }); setResult(r.data.result); }
    catch (e) { setErr(errMsg(e)); setResult(null); } finally { setBusy(false); }
  };
  return (
    <main className="spray-page">
      <PageTitle img="/sections/fasal.svg" imgAlt="Katai ke liye taiyar fasal" sub={hi ? 'Khet ka size aur per acre upaj ka andaz batao, kul quintal aur paisa andaz milega.' : 'Tell farm size and expected yield per acre, get total quintal and money estimate.'}>
        {hi ? '🌾 Upaj Andaz Hisaab — Kul Upaj Kitni?' : '🌾 Yield Estimate — How Much Total?'}
      </PageTitle>
      <ErrorBox msg={err} />
      <ol className="step-guide card mt-3" aria-label="Upaj andaz step by step">
        <li>{hi ? 'Khet ka size likho (acre / hectare / bigha)' : 'Enter farm size (acre / hectare / bigha)'}</li>
        <li>{hi ? 'Ek acre me kitne quintal upaj ka andaz hai, wo likho' : 'Enter expected quintal per acre'}</li>
        <li>{hi ? 'Rate pata ho to ₹ per quintal likho, paisa andaz bhi milega' : 'Add rate per quintal if known, money estimate will show'}</li>
      </ol>
      <div className="card grid gap-3 sm:grid-cols-2 mt-3">
        <Field id="upaj-area" label={hi ? 'Khet ka size' : 'Farm size'} type="number" min="0" step="0.1" value={area} onChange={e => setArea(e.target.value)} />
        <Select id="upaj-unit" label={hi ? 'Size kis me hai?' : 'Unit'} value={unit} onChange={e => setUnit(e.target.value)}>
          <option value="acre">Acre</option><option value="hectare">Hectare</option><option value="bigha">{hi ? 'Bigha (andaz)' : 'Bigha (approx)'}</option>
        </Select>
        <Field id="upaj-per-acre" label={hi ? 'Per acre upaj andaz (quintal)' : 'Expected yield per acre (quintal)'} type="number" min="0" step="0.1" value={perAcre} onChange={e => setPerAcre(e.target.value)} />
        <Field id="upaj-rate" label={hi ? 'Rate (₹ per quintal, chaaho to)' : 'Rate (₹ per quintal, optional)'} type="number" min="0" step="1" value={rate} onChange={e => setRate(e.target.value)} />
      </div>
      <button className="btn w-full mt-3" type="button" disabled={busy} onClick={calc}>
        {busy ? (hi ? 'Hisaab ho raha hai…' : 'Calculating…') : (hi ? '🌾 Upaj ka andaz karo' : '🌾 Estimate my yield')}
      </button>
      {result && (
        <section className="card mt-4" aria-label={hi ? 'Upaj andaz result' : 'Yield result'}>
          <h2 className="font-bold">{result.area} {result.unit} ({result.acres} acre) · {result.quintalPerAcre} quintal/acre</h2>
          <p className="text-2xl font-bold mt-2">🌾 {result.totalQuintal} quintal {hi ? 'upaj andaz' : 'expected yield'} ({result.totalKg.toLocaleString('en-IN')} kg)</p>
          {result.totalMoney !== null && <p className="text-xl font-extrabold mt-1">{hi ? 'Paisa andaz' : 'Money estimate'}: {inr(result.totalMoney)} <span className="text-sm font-normal">@ {inr(result.ratePerQuintal)}/quintal</span></p>}
          <p className="mt-2"><span className="badge badge-demo">DEMO</span> {result.source}</p>
          <p className="text-sm text-gray-600 mt-2">{result.note}</p>
        </section>)}
    </main>
  );
}

// --- Khad Bori Hisaab: kul bori aur kharcha ---
export function KhadHisaab() {
  const { lang } = useApp(); const hi = lang === 'hi';
  const [area, setArea] = useState('1'); const [unit, setUnit] = useState('acre');
  const [perAcre, setPerAcre] = useState('50'); const [bagKg, setBagKg] = useState('50'); const [price, setPrice] = useState('');
  const [result, setResult] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const calc = async () => {
    setBusy(true); setErr('');
    try { const r = await api.post('/khad-calc', { area: Number(area), unit, kgPerAcre: Number(perAcre), bagKg: Number(bagKg), pricePerBag: price === '' ? undefined : Number(price) }); setResult(r.data.result); }
    catch (e) { setErr(errMsg(e)); setResult(null); } finally { setBusy(false); }
  };
  return (
    <main className="spray-page">
      <PageTitle img="/sections/fasal.svg" imgAlt="Khad ki bori" sub={hi ? 'Khet ka size aur per acre khad batao, kul kitni bori lagegi aur kitna kharcha ayega simple hisaab milega.' : 'Tell farm size and fertiliser per acre, get total bags and cost estimate.'}>
        {hi ? '🧺 Khad Bori Hisaab — Kitni Bori Lagegi?' : '🧺 Fertiliser Bags — How Many Bags?'}
      </PageTitle>
      <ErrorBox msg={err} />
      <ol className="step-guide card mt-3" aria-label="Khad bori hisaab step by step">
        <li>{hi ? 'Khet ka size likho (acre / hectare / bigha)' : 'Enter farm size (acre / hectare / bigha)'}</li>
        <li>{hi ? 'Ek acre me kitna kg khad dalna hai, wo likho (dose expert/mitti jaanch se lein)' : 'Enter kg per acre (take the dose from expert/soil test)'}</li>
        <li>{hi ? 'Ek bori kitne kg ki hai aur daam pata ho to likho' : 'Enter bag weight, and price per bag if known'}</li>
      </ol>
      <div className="card grid gap-3 sm:grid-cols-2 mt-3">
        <Field id="khad-area" label={hi ? 'Khet ka size' : 'Farm size'} type="number" min="0" step="0.1" value={area} onChange={e => setArea(e.target.value)} />
        <Select id="khad-unit" label={hi ? 'Size kis me hai?' : 'Unit'} value={unit} onChange={e => setUnit(e.target.value)}>
          <option value="acre">Acre</option><option value="hectare">Hectare</option><option value="bigha">{hi ? 'Bigha (andaz)' : 'Bigha (approx)'}</option>
        </Select>
        <Field id="khad-per-acre" label={hi ? 'Per acre khad (kg)' : 'Fertiliser per acre (kg)'} type="number" min="0" step="1" value={perAcre} onChange={e => setPerAcre(e.target.value)} />
        <Field id="khad-bag-kg" label={hi ? 'Ek bori ka wazan (kg)' : 'One bag weight (kg)'} type="number" min="1" step="1" value={bagKg} onChange={e => setBagKg(e.target.value)} />
        <Field id="khad-price" label={hi ? 'Ek bori ka daam (₹, chaaho to)' : 'Price per bag (₹, optional)'} type="number" min="0" step="1" value={price} onChange={e => setPrice(e.target.value)} />
      </div>
      <button className="btn w-full mt-3" type="button" disabled={busy} onClick={calc}>
        {busy ? (hi ? 'Hisaab ho raha hai…' : 'Calculating…') : (hi ? '🧺 Bori ka hisaab karo' : '🧺 Calculate bags')}
      </button>
      {result && (
        <section className="card mt-4" aria-label={hi ? 'Khad bori result' : 'Fertiliser bags result'}>
          <h2 className="font-bold">{result.area} {result.unit} ({result.acres} acre) · {result.kgPerAcre} kg/acre</h2>
          <p className="text-2xl font-bold mt-2">🧺 {result.bagsToBuy} {hi ? 'bori kharidni hogi' : 'bags to buy'} ({result.totalKg.toLocaleString('en-IN')} kg {hi ? 'kul khad' : 'total'})</p>
          <p>{hi ? `Poori bori: ${result.fullBags} · Bacha hua hisaab: ${result.remainingKg} kg · Ek bori: ${result.bagKg} kg` : `Full bags: ${result.fullBags} · Remaining part: ${result.remainingKg} kg · One bag: ${result.bagKg} kg`}</p>
          {result.totalCost !== null && <p className="text-xl font-extrabold mt-1">{hi ? 'Kharcha andaz' : 'Cost estimate'}: {inr(result.totalCost)} <span className="text-sm font-normal">@ {inr(result.pricePerBag)}/bori</span></p>}
          <p className="mt-2"><span className="badge badge-demo">DEMO</span> {result.source}</p>
          <p className="text-sm text-gray-600 mt-2">{result.note}</p>
        </section>)}
    </main>
  );
}

// --- Mazdoor Hisaab: kul mazdoori kharcha ---
export function MajdoorHisaab() {
  const { lang } = useApp(); const hi = lang === 'hi';
  const [workers, setWorkers] = useState('5'); const [days, setDays] = useState('2');
  const [wage, setWage] = useState('400'); const [extra, setExtra] = useState('');
  const [result, setResult] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const calc = async () => {
    setBusy(true); setErr('');
    try { const r = await api.post('/majdoor-calc', { workers: Number(workers), days: Number(days), dailyWage: Number(wage), extraCost: extra === '' ? undefined : Number(extra) }); setResult(r.data.result); }
    catch (e) { setErr(errMsg(e)); setResult(null); } finally { setBusy(false); }
  };
  return (
    <main className="spray-page">
      <PageTitle img="/sections/kaam.svg" imgAlt="Khet me kaam karte mazdoor" sub={hi ? 'Kitne mazdoor, kitne din aur roz ki mazdoori batao, kul kharcha simple hisaab milega.' : 'Tell workers, days and daily wage, get total labour cost.'}>
        {hi ? '👷 Mazdoor Hisaab — Kul Kharcha Kitna?' : '👷 Labour Cost — Total How Much?'}
      </PageTitle>
      <ErrorBox msg={err} />
      <ol className="step-guide card mt-3" aria-label="Mazdoor hisaab step by step">
        <li>{hi ? 'Kitne mazdoor lageinge, wo likho' : 'Enter how many workers'}</li>
        <li>{hi ? 'Kaam kitne din chalega, wo likho' : 'Enter how many days'}</li>
        <li>{hi ? 'Ek mazdoor ki roz ki mazdoori likho, khana/auzaar kharcha ho to wo bhi' : 'Enter daily wage, plus food/tools cost if any'}</li>
      </ol>
      <div className="card grid gap-3 sm:grid-cols-2 mt-3">
        <Field id="majdoor-workers" label={hi ? 'Mazdoor kitne?' : 'Workers'} type="number" min="1" step="1" value={workers} onChange={e => setWorkers(e.target.value)} />
        <Field id="majdoor-days" label={hi ? 'Din kitne?' : 'Days'} type="number" min="0" step="0.5" value={days} onChange={e => setDays(e.target.value)} />
        <Field id="majdoor-wage" label={hi ? 'Roz ki mazdoori (₹ per mazdoor)' : 'Daily wage (₹ per worker)'} type="number" min="0" step="10" value={wage} onChange={e => setWage(e.target.value)} />
        <Field id="majdoor-extra" label={hi ? 'Khana/auzaar kharcha (₹, chaaho to)' : 'Food/tools cost (₹, optional)'} type="number" min="0" step="10" value={extra} onChange={e => setExtra(e.target.value)} />
      </div>
      <button className="btn w-full mt-3" type="button" disabled={busy} onClick={calc}>
        {busy ? (hi ? 'Hisaab ho raha hai…' : 'Calculating…') : (hi ? '👷 Mazdoori ka hisaab karo' : '👷 Calculate labour cost')}
      </button>
      {result && (
        <section className="card mt-4" aria-label={hi ? 'Mazdoor hisaab result' : 'Labour cost result'}>
          <h2 className="font-bold">{result.workers} {hi ? 'mazdoor' : 'workers'} × {result.days} {hi ? 'din' : 'days'} × {inr(result.dailyWage)}</h2>
          <p className="text-2xl font-bold mt-2">👷 {hi ? 'Kul kharcha' : 'Total cost'}: {inr(result.totalCost)}</p>
          <p>{hi ? `Mazdoor-din: ${result.workerDays} · Mazdoori: ${inr(result.wageCost)}` : `Worker-days: ${result.workerDays} · Wages: ${inr(result.wageCost)}`}{result.extraCost ? ` · ${hi ? 'Khana/auzaar' : 'Food/tools'}: ${inr(result.extraCost)}` : ''}</p>
          <p className="mt-2"><span className="badge badge-demo">DEMO</span> {result.source}</p>
          <p className="text-sm text-gray-600 mt-2">{result.note}</p>
        </section>)}
    </main>
  );
}

// --- Bhandaran Hisaab: godown/cold-storage kul kiraya ---
export function BhandaranHisaab() {
  const { lang } = useApp(); const hi = lang === 'hi';
  const [quintal, setQuintal] = useState('20'); const [months, setMonths] = useState('3');
  const [rate, setRate] = useState('30'); const [extra, setExtra] = useState('');
  const [result, setResult] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const calc = async () => {
    setBusy(true); setErr('');
    try { const r = await api.post('/bhandaran-calc', { quintal: Number(quintal), months: Number(months), ratePerQuintalMonth: Number(rate), extraCost: extra === '' ? undefined : Number(extra) }); setResult(r.data.result); }
    catch (e) { setErr(errMsg(e)); setResult(null); } finally { setBusy(false); }
  };
  return (
    <main className="spray-page">
      <PageTitle img="/sections/hisaab.svg" imgAlt="Godown me rakhi fasal" sub={hi ? 'Fasal godown ya cold-storage me rakhne ka kul kiraya simple hisaab me milega.' : 'Get total godown or cold-storage rent in a simple calculation.'}>
        {hi ? '🏪 Bhandaran Hisaab — Godown Kiraya Kitna?' : '🏪 Storage Cost — Godown Rent How Much?'}
      </PageTitle>
      <ErrorBox msg={err} />
      <ol className="step-guide card mt-3" aria-label="Bhandaran hisaab step by step">
        <li>{hi ? 'Fasal kitne quintal hai, wo likho' : 'Enter how many quintals'}</li>
        <li>{hi ? 'Kitne mahine rakhna hai, wo likho' : 'Enter how many months'}</li>
        <li>{hi ? 'Ek quintal ka ek mahina kiraya likho, loading kharcha ho to wo bhi' : 'Enter rent per quintal per month, plus loading cost if any'}</li>
      </ol>
      <div className="card grid gap-3 sm:grid-cols-2 mt-3">
        <Field id="bhandaran-quintal" label={hi ? 'Fasal (quintal)' : 'Crop (quintals)'} type="number" min="0" step="0.5" value={quintal} onChange={e => setQuintal(e.target.value)} />
        <Field id="bhandaran-months" label={hi ? 'Mahine kitne?' : 'Months'} type="number" min="0" step="0.5" value={months} onChange={e => setMonths(e.target.value)} />
        <Field id="bhandaran-rate" label={hi ? 'Kiraya (₹ per quintal per mahina)' : 'Rent (₹ per quintal per month)'} type="number" min="0" step="1" value={rate} onChange={e => setRate(e.target.value)} />
        <Field id="bhandaran-extra" label={hi ? 'Loading/transport kharcha (₹, chaaho to)' : 'Loading/transport cost (₹, optional)'} type="number" min="0" step="10" value={extra} onChange={e => setExtra(e.target.value)} />
      </div>
      <button className="btn w-full mt-3" type="button" disabled={busy} onClick={calc}>
        {busy ? (hi ? 'Hisaab ho raha hai…' : 'Calculating…') : (hi ? '🏪 Kiraye ka hisaab karo' : '🏪 Calculate storage rent')}
      </button>
      {result && (
        <section className="card mt-4" aria-label={hi ? 'Bhandaran hisaab result' : 'Storage cost result'}>
          <h2 className="font-bold">{result.quintal} quintal × {result.months} {hi ? 'mahine' : 'months'} × {inr(result.ratePerQuintalMonth)}</h2>
          <p className="text-2xl font-bold mt-2">🏪 {hi ? 'Kul kharcha' : 'Total cost'}: {inr(result.totalCost)}</p>
          <p>{hi ? `Kiraya: ${inr(result.rentCost)} · Per quintal kharcha: ${inr(result.perQuintalCost)}` : `Rent: ${inr(result.rentCost)} · Cost per quintal: ${inr(result.perQuintalCost)}`}{result.extraCost ? ` · ${hi ? 'Loading/transport' : 'Loading/transport'}: ${inr(result.extraCost)}` : ''}</p>
          <p className="mt-2"><span className="badge badge-demo">DEMO</span> {result.source}</p>
          <p className="text-sm text-gray-600 mt-2">{result.note}</p>
        </section>)}
    </main>
  );
}

// --- Dhulai Hisaab: fasal mandi le jaane ka kul kharcha ---
export function DhulaiHisaab() {
  const { lang } = useApp(); const hi = lang === 'hi';
  const [quintal, setQuintal] = useState('20'); const [trips, setTrips] = useState('2');
  const [rate, setRate] = useState('1500'); const [extra, setExtra] = useState('');
  const [result, setResult] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const calc = async () => {
    setBusy(true); setErr('');
    try { const r = await api.post('/dhulai-calc', { quintal: Number(quintal), trips: Number(trips), ratePerTrip: Number(rate), extraCost: extra === '' ? undefined : Number(extra) }); setResult(r.data.result); }
    catch (e) { setErr(errMsg(e)); setResult(null); } finally { setBusy(false); }
  };
  return (
    <main className="spray-page">
      <PageTitle img="/sections/hisaab.svg" imgAlt="Tractor trolley me fasal mandi ja rahi hai" sub={hi ? 'Fasal mandi ya godown le jaane ka kul dhulai kharcha simple hisaab me milega.' : 'Get total transport cost to take crop to mandi or godown.'}>
        {hi ? '🚜 Dhulai Hisaab — Mandi Le Jaane Ka Kharcha Kitna?' : '🚜 Transport Cost — Taking Crop To Mandi How Much?'}
      </PageTitle>
      <ErrorBox msg={err} />
      <ol className="step-guide card mt-3" aria-label="Dhulai hisaab step by step">
        <li>{hi ? 'Fasal kitne quintal hai, wo likho' : 'Enter how many quintals'}</li>
        <li>{hi ? 'Gaadi ke kitne chakkar lageinge, wo likho' : 'Enter how many trips'}</li>
        <li>{hi ? 'Ek chakkar ka kiraya likho, loading kharcha ho to wo bhi' : 'Enter rate per trip, plus loading cost if any'}</li>
      </ol>
      <div className="card grid gap-3 sm:grid-cols-2 mt-3">
        <Field id="dhulai-quintal" label={hi ? 'Fasal (quintal)' : 'Crop (quintals)'} type="number" min="0" step="0.5" value={quintal} onChange={e => setQuintal(e.target.value)} />
        <Field id="dhulai-trips" label={hi ? 'Chakkar kitne?' : 'Trips'} type="number" min="1" step="1" value={trips} onChange={e => setTrips(e.target.value)} />
        <Field id="dhulai-rate" label={hi ? 'Kiraya (₹ per chakkar)' : 'Rate (₹ per trip)'} type="number" min="0" step="10" value={rate} onChange={e => setRate(e.target.value)} />
        <Field id="dhulai-extra" label={hi ? 'Loading kharcha (₹, chaaho to)' : 'Loading cost (₹, optional)'} type="number" min="0" step="10" value={extra} onChange={e => setExtra(e.target.value)} />
      </div>
      <button className="btn w-full mt-3" type="button" disabled={busy} onClick={calc}>
        {busy ? (hi ? 'Hisaab ho raha hai…' : 'Calculating…') : (hi ? '🚜 Dhulai ka hisaab karo' : '🚜 Calculate transport cost')}
      </button>
      {result && (
        <section className="card mt-4" aria-label={hi ? 'Dhulai hisaab result' : 'Transport cost result'}>
          <h2 className="font-bold">{result.trips} {hi ? 'chakkar' : 'trips'} × {inr(result.ratePerTrip)} · {result.quintal} quintal</h2>
          <p className="text-2xl font-bold mt-2">🚜 {hi ? 'Kul kharcha' : 'Total cost'}: {inr(result.totalCost)}</p>
          <p>{hi ? `Dhulai: ${inr(result.transportCost)} · Per quintal kharcha: ${inr(result.perQuintalCost)}` : `Transport: ${inr(result.transportCost)} · Cost per quintal: ${inr(result.perQuintalCost)}`}{result.extraCost ? ` · ${hi ? 'Loading' : 'Loading'}: ${inr(result.extraCost)}` : ''}</p>
          <p className="mt-2"><span className="badge badge-demo">DEMO</span> {result.source}</p>
          <p className="text-sm text-gray-600 mt-2">{result.note}</p>
        </section>)}
    </main>
  );
}

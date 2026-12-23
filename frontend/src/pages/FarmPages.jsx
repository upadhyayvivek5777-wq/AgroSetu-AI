import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../api.js';
import { useApp } from '../context/AppContext.jsx';
import { PageTitle, Loading, ErrorBox, Empty, Field, Select, inr, BarChart, Avatar, ConfirmDialog } from '../components/ui.jsx';
import { StateDistrictSelect } from './ToolsPages.jsx';

export function Dashboard() {
  const { t, user } = useApp(); const [data, setData] = useState(null); const [fin, setFin] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { Promise.all([api.get('/dashboard'), api.get('/finance/summary')]).then(([a, b]) => { setData(a.data); setFin(b.data.summary); }).catch(e => setErr(errMsg(e))); }, []);
  if (err) return <main><PageTitle>{t('dashboard')}</PageTitle><ErrorBox msg={err} /></main>;
  if (!data) return <main><PageTitle>{t('dashboard')}</PageTitle><Loading /></main>;
  const cards = [['🌾 Farms', data.counts.farms, '/farms'], ['🗺️ Fields', data.counts.fields, '/farms'], ['🌱 Crops', data.counts.crops, '/crops'], ['💡 Pending advice', data.counts.pendingAdvisories, '/ai'], ['🔔 Unread notifications', data.counts.unreadNotifications, '/notifications'], ['💰 Estimated net return', fin ? inr(fin.estimatedNetReturn) : '-', '/finance']];
  return (
    <main>
      <PageTitle sub={t('tagline')}>{t('dashboard')} — {user?.name}</PageTitle>
      <section className="card mt-1 mb-4" style={{ background: 'linear-gradient(135deg,#eef7e6,#fff8e1)' }} aria-label="Today summary">
        <h2 className="font-bold text-leaf-900">🌅 {t('dashboard')} — Aaj Ka Haal / Today</h2>
        <p className="text-sm mt-1">{data.todaySummary ? `${data.todaySummary.activeCrops} fasal chal rahi hai · ${data.todaySummary.pendingAdvice} salah baki hai · ${data.todaySummary.unreadNotifications} nayi suchna · ${data.todaySummary.harvestSoon} fasal ki katai 14 din ke andar hai` : ''}</p>
        <nav className="flex gap-2 flex-wrap mt-3" aria-label="Quick shortcuts">
          <Link className="btn" to="/wazan">⚖️ Wazan Hisaab</Link>
          <Link className="btn btn-secondary" to="/calendar">📅 Fasal Calendar</Link>
          <Link className="btn btn-secondary" to="/ai">📸 Photo Bimari Jaanch</Link>
          <Link className="btn btn-secondary" to="/soil-weather">🌦️ Mausam</Link>
          <Link className="btn btn-secondary" to="/harvest-sale">🌾 Katai-Bikri</Link>
          <Link className="btn btn-secondary" to="/report">🖨️ Report</Link>
        </nav>
      </section>
      <section className="grid-cards" aria-label="Summary">
        {cards.map(([h, v, to]) => <Link key={h} to={to} className="card" style={{ textDecoration: 'none' }}><h2 className="font-bold text-leaf-900">{h}</h2><p className="text-2xl font-extrabold mt-1">{v}</p></Link>)}
      </section>
      {data.cropCalendar?.length > 0 && <section className="card mt-4"><h2 className="font-bold mb-2">📅 Fasal Calendar — Aage Kya</h2>
        <ul className="grid gap-2">{data.cropCalendar.map(c => <li key={c.cropId}><strong>{c.cropName}</strong> — {c.stageHindi}{c.daysCompleted !== null && c.daysCompleted >= 0 ? `, ${c.daysCompleted} din ki fasal` : ''}{c.daysToHarvest !== null && c.daysToHarvest >= 0 ? `, katai me ${c.daysToHarvest} din` : ''}<br /><span className="text-sm text-gray-600">💡 {c.reminder}</span></li>)}</ul>
        <Link className="btn btn-secondary mt-3" to="/calendar">Pura Calendar Dekhein</Link></section>}
      {data.wazanSummary?.records > 0 && <section className="card mt-4"><h2 className="font-bold mb-2">⚖️ Wazan Hisaab</h2>
        <p>{data.wazanSummary.records} hisaab save hai · Kul {data.wazanSummary.totalKg} kg · Kul paisa {inr(data.wazanSummary.totalMoney)}</p>
        <Link className="btn btn-secondary mt-3" to="/wazan">Naya Hisaab Karein</Link></section>}
      {data.chart && <section className="card mt-4"><h2 className="font-bold mb-2">💰 Paisa Chart / Finance Chart (real records se)</h2><BarChart data={data.chart} /></section>}
      {data.remainingHarvest?.length > 0 && <section className="card mt-4"><h2 className="font-bold mb-2">📦 Bacha hua harvest / Remaining Stock</h2>
        <ul className="grid gap-2">{data.remainingHarvest.map(h => <li key={h.id} className="flex justify-between gap-2 flex-wrap"><span>{h.cropName}: <strong>{h.remainingQuantity} / {h.quantity} {h.unit}</strong></span>{h.lowStock && <span className="badge badge-warn">Kam bacha hai / Low stock</span>}</li>)}</ul></section>}
      {data.recentActivity?.length > 0 && <section className="card mt-4"><h2 className="font-bold mb-2">🕐 Recent Activity / Hal ki gatividhi</h2>
        <ul className="grid gap-1 text-sm">{data.recentActivity.map((a, i) => <li key={i}><span className="badge">{a.type}</span> {String(a.date).slice(0,10)} — {a.text}</li>)}</ul></section>}
      <section className="card mt-4"><h2 className="font-bold mb-2">Recent crops / हाल की फसल</h2>
        {data.crops.length ? <ul className="grid gap-1">{data.crops.map(c => <li key={c.id}>{c.cropName} — {c.stage} <span className="badge">{c.status}</span>{c.isDemo && <span className="badge badge-demo ml-1">{t('demo')}</span>}</li>)}</ul> : <Empty />}
      </section>
    </main>
  );
}

export function Farms() {
  const { t } = useApp(); const [farms, setFarms] = useState(null); const [fields, setFields] = useState([]);
  const [err, setErr] = useState(''); const [form, setForm] = useState({ name: '', location: '', village: '', state: 'Uttar Pradesh', district: 'Bhadohi', latitude: '', longitude: '', area: '', areaUnit: 'acre' });
  const [fieldForm, setFieldForm] = useState({ farmId: '', name: '', area: '', areaUnit: 'acre', soilType: '' });
  const load = useCallback(() => Promise.all([api.get('/farms'), api.get('/fields')]).then(([a, b]) => { setFarms(a.data.items); setFields(b.data.items); }).catch(e => setErr(errMsg(e))), []);
  useEffect(() => { load(); }, [load]);
  const addFarm = async (e) => { e.preventDefault(); setErr('');
    try { await api.post('/farms', { ...form, area: Number(form.area) || undefined, latitude: form.latitude === '' ? undefined : Number(form.latitude), longitude: form.longitude === '' ? undefined : Number(form.longitude) }); setForm({ name: '', location: '', village: '', state: 'Uttar Pradesh', district: 'Bhadohi', latitude: '', longitude: '', area: '', areaUnit: 'acre' }); load(); }
    catch (e2) { setErr(errMsg(e2)); } };
  const addField = async (e) => { e.preventDefault(); setErr('');
    try { await api.post('/fields', { ...fieldForm, area: Number(fieldForm.area) || undefined }); setFieldForm({ farmId: '', name: '', area: '', areaUnit: 'acre', soilType: '' }); load(); }
    catch (e2) { setErr(errMsg(e2)); } };
  const del = async (kind, id) => { if (!window.confirm('Delete this record? / Ye record hataye?')) return;
    try { await api.delete(`/${kind}/${id}`); load(); } catch (e2) { setErr(errMsg(e2)); } };
  const useGps = () => { if (!navigator.geolocation) { setErr('Is browser me location nahi mil rahi. Koi baat nahi, ye optional hai.'); return; }
    navigator.geolocation.getCurrentPosition(p => setForm(f => ({ ...f, latitude: p.coords.latitude.toFixed(5), longitude: p.coords.longitude.toFixed(5) })), () => setErr('Location ki permission nahi mili. Koi baat nahi, ye optional hai.')); };
  return (
    <main>
      <PageTitle sub="Farm pehle, fir uske andar fields (plots) jodein.">{t('farms')}</PageTitle>
      <ErrorBox msg={err} />
      <form className="card grid gap-3 sm:grid-cols-2 mt-3" onSubmit={addFarm}>
        <h2 className="font-bold sm:col-span-2">Add Farm / खेत जोड़ें</h2>
        <Field id="farm-name" label="Farm name *" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
        <Field id="farm-village" label="Village / Gaon" value={form.village} onChange={e => setForm({ ...form, village: e.target.value })} />
        <StateDistrictSelect idPrefix="farm" state={form.state} district={form.district} lang={t('dashboard') === 'Dashboard' ? 'en' : 'hi'} onChange={({ state, district }) => setForm(f => ({ ...f, state, district }))} />
        <div className="card" style={{ background: '#f7fbf2' }}>
          <p className="font-semibold">📍 Khet ki location (optional)</p>
          <p className="text-sm text-gray-600 mt-1">{form.latitude && form.longitude ? 'Location mil gayi hai. Mausam ke liye kaam aayegi.' : 'Mausam ke liye chahiye to neeche wala button dabayein. Na dabayein to bhi farm ban jayega.'}</p>
          <button className="btn btn-secondary mt-2" type="button" onClick={useGps}>📍 Meri location lo</button>
        </div>
        <Field id="farm-area" label="Total area" type="number" min="0" step="any" value={form.area} onChange={e => setForm({ ...form, area: e.target.value })} />
        <Select id="farm-unit" label="Area unit" value={form.areaUnit} onChange={e => setForm({ ...form, areaUnit: e.target.value })}><option>acre</option><option>hectare</option><option>bigha</option></Select>
        <div className="flex gap-2 sm:col-span-2"><button className="btn" type="submit">{t('add')} Farm</button></div>
      </form>
      {farms === null ? <div className="mt-4"><Loading /></div> : farms.length === 0 ? <div className="mt-4"><Empty /></div> : (
        <section className="grid-cards mt-4" aria-label="Your farms">
          {farms.map(f => (
            <article key={f.id} className="card">
              <h2 className="font-bold text-leaf-900">{f.name} {f.isDemo && <span className="badge badge-demo">{t('demo')}</span>}</h2>
              <p className="text-sm text-gray-600">{[f.village, f.district, f.state].filter(Boolean).join(', ') || f.location || '-'} · {f.area || '-'} {f.areaUnit || ''}</p>
              <p className="text-sm text-gray-600">{f.latitude && f.longitude ? '📍 Location save hai, mausam mil sakta hai.' : 'Location nahi di gayi (optional hai).'}</p>
              <h3 className="font-semibold mt-2">Fields</h3>
              <ul className="text-sm grid gap-1">
                {fields.filter(x => x.farmId === f.id).map(x => <li key={x.id} className="flex justify-between gap-2"><span>{x.name} — {x.area || '-'} {x.areaUnit || ''}, {x.soilType || ''}</span><button type="button" className="btn btn-danger" style={{ minHeight: 32, padding: '.2rem .6rem' }} onClick={() => del('fields', x.id)}>{t('delete')}</button></li>)}
                {fields.filter(x => x.farmId === f.id).length === 0 && <li className="text-gray-500">No field yet</li>}
              </ul>
              <button type="button" className="btn btn-danger mt-3" onClick={() => del('farms', f.id)}>{t('delete')} Farm</button>
            </article>))}
        </section>)}
      <form className="card grid gap-3 sm:grid-cols-2 mt-4" onSubmit={addField}>
        <h2 className="font-bold sm:col-span-2">Add Field / प्लॉट जोड़ें</h2>
        <Select id="field-farm" label="Farm *" required value={fieldForm.farmId} onChange={e => setFieldForm({ ...fieldForm, farmId: e.target.value })}>
          <option value="">Select farm</option>{(farms || []).map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
        </Select>
        <Field id="field-name" label="Field name *" required value={fieldForm.name} onChange={e => setFieldForm({ ...fieldForm, name: e.target.value })} />
        <Field id="field-area" label="Field area" type="number" min="0" step="any" value={fieldForm.area} onChange={e => setFieldForm({ ...fieldForm, area: e.target.value })} />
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
      <PageTitle sub="Har crop ek field se juda hota hai. Stage update karte rahein.">{t('crops')}</PageTitle>
      <ErrorBox msg={err} />
      <form className="card grid gap-3 sm:grid-cols-2 mt-3" onSubmit={add}>
        <h2 className="font-bold sm:col-span-2">Register Crop Cycle / फसल दर्ज करें</h2>
        <Select id="crop-field" label="Field *" required value={form.fieldId} onChange={e => setForm({ ...form, fieldId: e.target.value })}>
          <option value="">Select field</option>{fields.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
        </Select>
        <Field id="crop-name" label="Crop name / Fasal ka naam *" required value={form.cropName} onChange={e => setForm({ ...form, cropName: e.target.value })} />
        <Field id="crop-variety" label="Variety" value={form.variety} onChange={e => setForm({ ...form, variety: e.target.value })} />
        <Field id="crop-seed" label="Seed information" value={form.seedInfo} onChange={e => setForm({ ...form, seedInfo: e.target.value })} />
        <Select id="crop-season" label="Season" value={form.season} onChange={e => setForm({ ...form, season: e.target.value })}><option>Rabi</option><option>Kharif</option><option>Zaid</option></Select>
        <Select id="crop-stage" label="Current stage" value={form.stage} onChange={e => setForm({ ...form, stage: e.target.value })}>
          {['sowing','germination','vegetative','flowering','fruiting','maturity','harvest-ready'].map(s => <option key={s}>{s}</option>)}
        </Select>
        <Field id="crop-sowing" label="Sowing date" type="date" value={form.sowingDate} onChange={e => setForm({ ...form, sowingDate: e.target.value })} />
        <Field id="crop-harvest-date" label="Expected harvest date" type="date" value={form.expectedHarvestDate} onChange={e => setForm({ ...form, expectedHarvestDate: e.target.value })} />
        <button className="btn sm:col-span-2" type="submit">{t('add')} Crop</button>
      </form>
      <div className="card grid gap-3 sm:grid-cols-3 mt-4">
        <Field id="crop-search" label={`${t('search')} crop`} value={q} onChange={e => setQ(e.target.value)} placeholder="Fasal ka naam likhein" />
        <Select id="crop-stage-filter" label="Stage filter" value={stageFilter} onChange={e => setStageFilter(e.target.value)}>
          <option value="">All stages</option>{['sowing','germination','vegetative','flowering','fruiting','maturity','harvest-ready'].map(x => <option key={x}>{x}</option>)}
        </Select>
        <Select id="crop-sort" label="Sort" value={sort} onChange={e => setSort(e.target.value)}>
          <option value="new">Newest first</option><option value="name">Name A-Z</option><option value="sowing">Sowing date</option>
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
              <div className="mt-2"><label className="label" htmlFor={`stage-${c.id}`}>Update stage</label>
                <select id={`stage-${c.id}`} className="input" value={c.stage} onChange={e => setStage(c, e.target.value)}>
                  {['sowing','germination','vegetative','flowering','fruiting','maturity','harvest-ready'].map(s => <option key={s}>{s}</option>)}
                </select></div>
              <div className="flex gap-2 mt-3 flex-wrap">
                <Link className="btn btn-secondary" to={`/history/${c.id}`}>History</Link>
                <button type="button" className="btn btn-danger" onClick={() => del(c.id)}>{t('delete')}</button>
              </div>
            </article>))}
        </section>)}
    </main>
  );
}

import { useState, useEffect, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errMsg } from '../api.js';
import { useApp } from '../context/AppContext.jsx';
import { PageTitle, Loading, ErrorBox, Empty, Field, Select, inr, Avatar, PasswordField, ConfirmDialog } from '../components/ui.jsx';
import { StateDistrictSelect } from './ToolsPages.jsx';

export function MandiMarket() {
  const { t } = useApp(); const [mandis, setMandis] = useState(null); const [listings, setListings] = useState([]);
  const [disclaimer, setDisclaimer] = useState(''); const [q, setQ] = useState(''); const [err, setErr] = useState(''); const [mandiSort, setMandiSort] = useState(''); const [mq, setMq] = useState(''); const [mcat, setMcat] = useState(''); const [msort, setMsort] = useState('');
  const [form, setForm] = useState({ title: '', category: 'Seeds', price: '', unit: '₹', description: '' }); const [mandiState, setMandiState] = useState('Uttar Pradesh'); const [mandiDistrict, setMandiDistrict] = useState('Bhadohi'); const [mandiMode, setMandiMode] = useState('demo'); const { lang } = useApp();
  const load = useCallback((query = '', sort = mandiSort, st = mandiState, dist = mandiDistrict) => Promise.all([api.get('/mandi', { params: { q: query, sort, state: st || undefined, district: dist || undefined } }), api.get('/marketplace')])
    .then(([a, b]) => { setMandis(a.data.items); setDisclaimer(a.data.disclaimer); setMandiMode(a.data.mode || 'demo'); setListings(b.data.items); }).catch(e => setErr(errMsg(e))), []);
  useEffect(() => { load(); }, [load]);
  const addListing = async (e) => { e.preventDefault(); try { await api.post('/marketplace', { ...form, price: Number(form.price) }); setForm({ title: '', category: 'Seeds', price: '', unit: '₹', description: '' }); load(q); } catch (e2) { setErr(errMsg(e2)); } };
  return (
    <main>
      <PageTitle img="/sections/mandi.svg" imgAlt="Mandi me bori aur tarazu" sub={disclaimer}>{t('mandi')}</PageTitle>
      <ErrorBox msg={err} />
      <form className="flex gap-2 mt-3" onSubmit={e => { e.preventDefault(); load(q); }}>
        <div className="flex-1"><label className="label" htmlFor="mandi-search">Search mandi / crop / district</label>
          <input id="mandi-search" className="input" value={q} onChange={e => setQ(e.target.value)} placeholder="Mandi ya fasal ka naam likhein" /></div>
        <div className="flex items-end"><button className="btn" type="submit">{t('search')}</button></div>
      </form>
      <div className="card grid gap-3 sm:grid-cols-2 mt-3">
        <StateDistrictSelect idPrefix="mandi" state={mandiState} district={mandiDistrict} lang={lang}
          onChange={({ state, district }) => { setMandiState(state); setMandiDistrict(district); load(q, mandiSort, state, district); }} />
        <Select id="mandi-sort" label="Mandi daam ka kram / Mandi price sort" value={mandiSort} onChange={e => { setMandiSort(e.target.value); load(q, e.target.value); }}>
          <option value="">Aam kram / Default</option><option value="price-asc">Price kam se zyada</option><option value="price-desc">Price zyada se kam</option>
        </Select>
        <Field id="market-search" label={`${t('search')} marketplace`} value={mq} onChange={e => setMq(e.target.value)} placeholder="Cheez ka naam likhein" />
        <Select id="market-category" label="Bazaar prakar / Marketplace category" value={mcat} onChange={e => setMcat(e.target.value)}>
          <option value="">Sab prakar / All categories</option>{['Seeds','Equipment','Irrigation','Services','Produce'].map(x => <option key={x}>{x}</option>)}
        </Select>
        <Select id="market-sort" label="Bazaar kram / Marketplace sort" value={msort} onChange={e => setMsort(e.target.value)}>
          <option value="">Aam kram / Default</option><option value="price-asc">Price kam se zyada</option><option value="price-desc">Price zyada se kam</option>
        </Select>
      </div>
      <div className="card mt-4" role="status">
        <p className="text-lg font-bold">{mandiMode === 'live' ? '🟢 LIVE bhav — Agmarknet (sarkari)' : '🟡 DEMO bhav — asli bhav nahi'} {mandiDistrict && <>· {mandiDistrict} jila ka bhav</>}</p>
        <p className="text-sm text-gray-600">Rajya aur jila chunein, waha ka gehu, dhan, chawal aadi ka bhav (₹/quintal) dikhega. {mandiMode !== 'live' && 'Asli LIVE bhav ke liye data.gov.in ki free API key chahiye.'}</p>
      </div>
      {mandis === null ? <div className="mt-4"><Loading /></div> : mandis.length === 0 ? <div className="mt-4"><Empty /></div> : (
        <section className="grid-cards mt-4" aria-label="Mandi bhav district wise">
          {mandis.map(m => <article key={m.id} className="card"><h2 className="text-xl font-bold">{m.cropHi ? `${m.cropHi} / ` : ''}{m.crop} {m.isDemo ? <span className="badge badge-demo">DEMO</span> : <span className="badge">🟢 LIVE</span>}</h2>
            <p className="text-2xl font-bold text-leaf-900">{inr(m.price)} <span className="text-sm">{m.priceUnit}</span></p>
            {(m.minPrice || m.maxPrice) ? <p className="text-sm">Kam se kam {inr(m.minPrice)} · Zyada se zyada {inr(m.maxPrice)}</p> : null}
            <p className="text-xs text-gray-500">{m.name} · {m.district}, {m.state} · Bhav tareekh {m.priceDate} · {m.source}</p></article>)}
        </section>)}
      <section className="mt-6">
        <h2 className="text-xl font-bold text-leaf-900">Marketplace / बाज़ार</h2>
        <p className="text-sm text-gray-600">No payment processing. Verified seller badge alag dikhta hai, unverified par dhyan dein.</p>
        <div className="grid-cards mt-3">
          {listings.filter(l => (!mq || JSON.stringify(l).toLowerCase().includes(mq.toLowerCase())) && (!mcat || l.category === mcat))
            .sort((a,b) => msort === 'price-asc' ? a.price - b.price : msort === 'price-desc' ? b.price - a.price : 0)
            .map(l => <article key={l.id} className="card"><h3 className="font-bold">{l.title}</h3>
            <p className="text-sm">{inr(l.price)} {l.unit} · {l.category}</p>
            <p className="text-sm">Seller: {l.seller} {l.verifiedSeller ? <span className="badge">✓ Verified Seller</span> : <span className="badge badge-warn">Unverified Seller</span>} {l.isDemo && <span className="badge badge-demo">{t('demo')}</span>}</p>
            <p className="text-sm text-gray-600">{l.description}</p>
            {l.isMine && <button type="button" className="btn btn-danger mt-2" onClick={async () => { if (!window.confirm('Delete this listing? / Ye listing hataye?')) return; try { await api.delete(`/marketplace/${l.id}`); load(q); } catch (e2) { setErr(errMsg(e2)); } }}>{t('delete')} Listing</button>}</article>)}
        </div>
      </section>
      <form className="card grid gap-3 sm:grid-cols-2 mt-4" onSubmit={addListing}>
        <h2 className="font-bold sm:col-span-2">Bazaar me cheez jodein / Add Marketplace Listing</h2>
        <Field id="listing-title" label="Naam / Title *" required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
        <Select id="listing-category" label="Prakar / Category" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{['Seeds','Equipment','Irrigation','Services','Produce'].map(x => <option key={x}>{x}</option>)}</Select>
        <Field id="listing-price" label="Daam ₹ / Price ₹ *" type="number" min="0" required value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} />
        <Field id="listing-unit" label="Ikai / Unit" value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} />
        <Field id="listing-desc" label="Jankari / Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
        <div className="flex items-end"><button className="btn w-full" type="submit">{t('add')} Listing</button></div>
      </form>
    </main>
  );
}

export function Schemes() {
  const { t, lang } = useApp(); const hi = lang === 'hi';
  const [items, setItems] = useState(null); const [categories, setCategories] = useState([]);
  const [disclaimer, setDisclaimer] = useState(''); const [err, setErr] = useState('');
  const [q, setQ] = useState(''); const [category, setCategory] = useState('');
  const load = useCallback((query = q, cat = category) => {
    setErr('');
    api.get('/schemes', { params: { q: query || undefined, category: cat || undefined } })
      .then(r => { setItems(r.data.items); setCategories(r.data.categories || []); setDisclaimer(r.data.disclaimer); })
      .catch(e => setErr(errMsg(e)));
  }, [q, category]);
  useEffect(() => { load('', ''); }, []); // pehli baar saari yojana
  return (
    <main>
      <PageTitle img="/sections/yojana.svg" imgAlt="Sarkari yojana bhawan" sub={disclaimer}>{t('schemes')}</PageTitle>
      <ErrorBox msg={err} />
      <form className="card grid gap-3 sm:grid-cols-3 mt-3" onSubmit={e => { e.preventDefault(); load(); }}>
        <Field id="scheme-search" label={hi ? 'Yojana khojein' : 'Search scheme'} value={q} onChange={e => setQ(e.target.value)} placeholder={hi ? 'Yojana ka naam likhein' : 'Type scheme name'} />
        <Select id="scheme-category" label={hi ? 'Prakar chunein' : 'Choose category'} value={category} onChange={e => { setCategory(e.target.value); load(q, e.target.value); }}>
          <option value="">{hi ? 'Saari yojana' : 'All schemes'}</option>
          {categories.map(c => <option key={c.category} value={c.category}>{hi ? c.categoryHi : c.category}</option>)}
        </Select>
        <div className="flex items-end gap-2">
          <button className="btn" type="submit">{t('search')}</button>
          {(q || category) && <button className="btn btn-secondary" type="button" onClick={() => { setQ(''); setCategory(''); load('', ''); }}>{hi ? 'Saaf karein' : 'Clear'}</button>}
        </div>
      </form>
      {items === null ? <div className="mt-4"><Loading /></div> : items.length === 0 ? (
        <section className="card mt-4" role="status">
          <h2 className="font-bold">{hi ? 'Is naam ki yojana nahi mili' : 'No scheme found with this name'}</h2>
          <p className="text-sm mt-1">{hi ? 'Naam chhota karke likhein, ya Saaf karein dabakar saari yojana dekhein.' : 'Try a shorter name, or press Clear to see all schemes.'}</p>
        </section>) : <section className="grid-cards mt-4" aria-label="Government schemes">
        {items.map(s => <article key={s.id || s.name} className="card">
          <p className="text-xs"><span className="badge">{hi ? (s.categoryHi || s.category) : s.category}</span> <span className="badge">{s.state === 'All India' ? (hi ? 'Poore Bharat me' : 'All India') : (hi ? 'Rajya ke hisaab se' : 'State-wise')}</span></p>
          <h2 className="font-bold text-leaf-900 mt-2">{s.name}</h2>
          <p className="text-sm mt-1">{hi ? (s.summaryHi || s.summary) : s.summary}</p>
          <p className="text-sm mt-2"><strong>{hi ? 'Kaun aavedan kar sakta hai:' : 'Who can apply:'}</strong> {s.whoCanApply}</p>
          <p className="text-sm mt-1"><strong>{hi ? 'Kaise aavedan karein:' : 'How to apply:'}</strong> {s.howToApply}</p>
          <p className="text-sm mt-2"><strong>{hi ? 'Kagaz:' : 'Documents:'}</strong> {s.documents.join(', ')}</p>
          <p className="text-xs text-gray-500 mt-1">{hi ? 'Sarkari jaankari:' : 'Source:'} {s.source}. {s.lastUpdatedNote}</p>
          <a className="btn btn-secondary mt-3" href={s.officialLink} target="_blank" rel="noreferrer">{hi ? 'Sarkari website kholein' : 'Open official website'} ↗</a>
        </article>)}
      </section>}
      <p className="text-xs text-gray-500 mt-4">{hi ? 'Dhyan dein: ye app aavedan nahi bhejta aur yojana milne ki guarantee nahi deta. Aakhri jaankari sarkari website par hi dekhein.' : 'Note: this app does not submit applications and does not guarantee any scheme. Check the official website for final information.'}</p>
    </main>
  );
}

export function Notifications() {
  const { t } = useApp(); const [items, setItems] = useState(null); const [err, setErr] = useState('');
  const load = useCallback(() => api.get('/notifications').then(r => setItems(r.data.items)).catch(e => setErr(errMsg(e))), []);
  useEffect(() => { load(); }, [load]);
  const markRead = async (id) => { try { await api.patch(`/notifications/${id}/read`); load(); } catch (e) { setErr(errMsg(e)); } };
  const reminders = async () => { try { await api.post('/notifications/reminders'); load(); } catch (e) { setErr(errMsg(e)); } };
  return (
    <main>
      <PageTitle img="/sections/suchna.svg" imgAlt="Suchna ghanti">{t('notifications')}</PageTitle>
      <ErrorBox msg={err} />
      <div className="flex gap-2 flex-wrap mb-3">
        <button className="btn" type="button" onClick={reminders}>Fasal yaad-dihani banayein / Generate reminders</button>
        <button className="btn btn-danger" type="button" onClick={async () => { if (!window.confirm('Delete all notifications? / Saari suchna delete karein?')) return; try { await api.delete('/notifications'); load(); } catch (e) { setErr(errMsg(e)); } }}>Clear all / Saari delete karein</button>
      </div>
      {items === null ? <Loading /> : items.length === 0 ? <Empty /> : (
        <section className="grid gap-3" aria-label="Notifications">
          {items.map(n => <article key={n.id} className="card" style={{ opacity: n.read ? 0.65 : 1 }}>
            <h2 className="font-bold">{n.title} {!n.read && <span className="badge">New</span>}</h2>
            <p className="text-sm">{n.message}</p>
            <p className="text-xs text-gray-500">{new Date(n.createdAt).toLocaleString('en-IN')}</p>
            <div className="flex gap-2 mt-2 flex-wrap">
              {!n.read && <button className="btn btn-secondary" type="button" onClick={() => markRead(n.id)}>Padha hua karein / Mark as read</button>}
              <button className="btn btn-danger" type="button" onClick={async () => { if (!window.confirm('Delete this notification?')) return; try { await api.delete(`/notifications/${n.id}`); load(); } catch (e) { setErr(errMsg(e)); } }}>{t('delete')}</button>
            </div>
          </article>)}
        </section>)}
    </main>
  );
}

export function Profile() {
  const { t, lang, setLang, user, logout } = useApp(); const [delPass, setDelPass] = useState(''); const [delConfirm, setDelConfirm] = useState(''); const [confirmOpen, setConfirmOpen] = useState(false); const [form, setForm] = useState(null); const [err, setErr] = useState(''); const [msg, setMsg] = useState('');
  useEffect(() => { api.get('/profile').then(r => setForm(r.data.profile || {})).catch(e => setErr(errMsg(e))); }, []);
  if (!form) return <main><PageTitle>{t('profile')}</PageTitle>{err ? <ErrorBox msg={err} /> : <Loading />}</main>;
  const save = async (e) => { e.preventDefault(); setErr(''); setMsg('');
    try { const r = await api.put('/profile', form); setForm(r.data.profile); if (r.data.profile.language) setLang(r.data.profile.language); setMsg('saved'); }
    catch (e2) { setErr(errMsg(e2)); } };
  const downloadMyData = async () => { setErr(''); try { const r = await api.get('/my-data'); const blob = new Blob([JSON.stringify(r.data, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'agrosetu-mera-data.json'; a.click(); URL.revokeObjectURL(url); setMsg('data-saved'); } catch (e2) { setErr(errMsg(e2)); } };
  const F = (id, label, key, type = 'text') => <Field id={id} label={label} type={type} value={form[key] || ''} onChange={e => setForm({ ...form, [key]: e.target.value })} />;
  return (
    <main className="max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-2"><Avatar name={user?.name} size={56} /><div>
        <PageTitle img="/sections/profile.svg" imgAlt="Kisan profile" sub={`${user?.email} · Role: ${user?.role}`}>{t('profile')} — {user?.name}</PageTitle></div></div>
      <ErrorBox msg={err} />
      {(!form.mobile || !form.village) && <section className="card mt-3" style={{ background: '#fff8e1' }} aria-label="Profile complete karein">
        <h2 className="font-bold">📝 {lang === 'hi' ? 'Profile baad me pura karein' : 'Complete your profile later'}</h2>
        <p className="text-sm mt-1">{lang === 'hi' ? 'Mobile, gaon, rajya aur jila abhi bhar sakte hain, ya baad me bhi chalega. Koi jaldi nahi hai.' : 'You can fill mobile, village, state and district now, or later. No hurry.'}</p>
        <Link className="btn btn-secondary mt-3" to="/dashboard">{lang === 'hi' ? 'Baad me pura karein — Dashboard par jayein' : 'Do it later — Go to Dashboard'}</Link>
      </section>}
      <form className="card grid gap-3 sm:grid-cols-2 mt-3" onSubmit={save}>
        {F('profile-name', 'Full name', 'fullName')}
        {F('profile-mobile', 'Mobile (10 digit)', 'mobile', 'tel')}
        {F('profile-village', 'Village', 'village')}
        <StateDistrictSelect idPrefix="profile" state={form.state || 'Uttar Pradesh'} district={form.district || ''} lang={lang} onChange={({ state, district }) => setForm(f => ({ ...f, state, district }))} />
        {F('profile-location', 'Farm location', 'farmLocation')}
        <Select id="profile-language" label="Preferred language / भाषा" value={form.language || lang} onChange={e => { setForm({ ...form, language: e.target.value }); setLang(e.target.value); }}>
          <option value="hi">Hindi / हिंदी</option><option value="en">English</option>
        </Select>
        <div className="flex items-end"><button className="btn w-full" type="submit">{t('save')} Profile</button></div>
      </form>
      {msg === 'saved' && <section className="card success-box mt-3" role="status" aria-label="Profile save ho gaya, agla step">
        <h2 className="font-bold text-lg">✅ {lang === 'hi' ? 'Profile save ho gaya!' : 'Profile saved!'}</h2>
        <p className="text-sm mt-1">{lang === 'hi' ? 'Ab bas ye 3 step karo, zyada dekhna nahi padega:' : 'Now just do these 3 steps:'}</p>
        <ol className="step-guide mt-2">
          <li>{lang === 'hi' ? 'Neeche bade button par click karo — 1. Khet jodo' : 'Click the big button below — 1. Add farm'}</li>
          <li>{lang === 'hi' ? 'Khet save karo, fir wahi neeche Agla step dabao — 2. Fasal jodo' : 'Save farm, then press Next step — 2. Add crop'}</li>
          <li>{lang === 'hi' ? 'Fir Agla step dabate jao — 3. Mitti aur Mausam, aise hi ek-ek karke sab hoga' : 'Keep pressing Next step — 3. Soil and Weather, one by one'}</li>
        </ol>
        <div className="flex gap-2 mt-3 flex-wrap">
          <Link className="btn" to="/farms">{lang === 'hi' ? '👉 1. Khet jodo — yahi click karo' : '👉 1. Add farm — click here'}</Link>
        </div>
      </section>}
      <section className="card mt-4 data-save-card" aria-label="Mera data save karein">
        <h2 className="font-bold text-lg">💾 {lang === 'hi' ? 'Mera data save karein' : 'Save my data'}</h2>
        <p className="text-sm mt-1">{lang === 'hi' ? 'Apna khet, fasal, hisaab, wazan, photo jaanch aur AI chat — sab ek file me apne paas save kar lein. Password is file me nahi aayega.' : 'Save your farms, crops, accounts, weight, photo checks and AI chat in one file. Password is never included.'}</p>
        <button className="btn mt-3" type="button" onClick={downloadMyData}>⬇️ {lang === 'hi' ? 'Mera saara data download karein' : 'Download all my data'}</button>
        {msg === 'data-saved' && <p className="text-sm mt-2" role="status">✅ {lang === 'hi' ? 'Data file save ho gayi. Downloads folder me dekhein.' : 'Data file saved. Check your Downloads folder.'}</p>}
      </section>
      <section className="card mt-4" style={{ borderColor: '#f3b8b8' }}>
        <h2 className="font-bold" style={{ color: '#b3261e' }}>⚠️ Delete Account / Account Delete Karein</h2>
        <p className="text-sm mt-1">Account delete karne se aapke saare farm, crop, hisaab aur record hamesha ke liye delete ho jayenge. Ye wapas nahi aayega.</p>
        <div className="grid gap-3 sm:grid-cols-2 mt-3">
          <PasswordField id="delete-account-password" label="Apna password likhein" value={delPass} onChange={e => setDelPass(e.target.value)} />
          <Field id="delete-account-confirm" label="Confirm karne ke liye DELETE likhein" value={delConfirm} onChange={e => setDelConfirm(e.target.value)} placeholder="DELETE" />
        </div>
        {delConfirm && delConfirm.trim() !== 'DELETE' && <p className="delete-hint" role="alert">Galat likha hai. Dusre box me password nahi, sirf <strong>DELETE</strong> bade aksharo me likhein. Tabhi Delete Account button chalega.</p>}
        {!delConfirm && <p className="delete-hint">Delete karna hai to pehle password likhein, fir dusre box me sirf <strong>DELETE</strong> bade aksharo me likhein.</p>}
        {delConfirm.trim() === 'DELETE' && !delPass && <p className="delete-hint" role="alert">DELETE sahi hai. Ab pehle box me apna password bhi likhein.</p>}
        <button className="btn btn-danger mt-3" type="button" disabled={delConfirm.trim() !== 'DELETE' || !delPass} onClick={() => setConfirmOpen(true)}>{t('delete')} Account</button>
      </section>
      <ConfirmDialog open={confirmOpen} title="Pakka account delete karein?" message="Saara data hamesha ke liye delete ho jayega."
        confirmLabel={t('confirmDelete')} cancelLabel={t('cancel')} onCancel={() => setConfirmOpen(false)}
        onConfirm={async () => { setConfirmOpen(false); try { await api.delete('/auth/account', { data: { password: delPass, confirm: 'DELETE' } }); logout(); window.location.href = '/'; } catch (e2) { setErr(errMsg(e2)); } }} />
    </main>
  );
}

export function History() {
  const { cropId } = useParams(); const [data, setData] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { api.get(`/history/${cropId}`).then(r => setData(r.data)).catch(e => setErr(errMsg(e))); }, [cropId]);
  if (err) return <main><PageTitle>Fasal ka pichla hisaab / Crop History</PageTitle><ErrorBox msg={err} /></main>;
  if (!data) return <main><PageTitle>Fasal ka pichla hisaab / Crop History</PageTitle><Loading /></main>;
  return (
    <main>
      <PageTitle sub={`${data.crop.cropName} · ${data.crop.season || ''} · Stage ${data.crop.stage}`}>Crop History / फसल इतिहास</PageTitle>
      {data.timeline.length === 0 ? <Empty /> : <ol className="grid gap-2">
        {data.timeline.map((x, i) => <li key={i} className="card"><span className="badge">{x.type}</span> <span className="text-xs text-gray-500">{String(x.date).slice(0, 10)}</span><p className="text-sm mt-1">{x.text}</p></li>)}
      </ol>}
    </main>
  );
}

export function Admin() {
  const { t, user } = useApp(); const [stats, setStats] = useState(null); const [users, setUsers] = useState([]); const [logs, setLogs] = useState([]); const [err, setErr] = useState('');
  useEffect(() => { Promise.all([api.get('/admin/stats'), api.get('/admin/users'), api.get('/admin/audit-logs')])
    .then(([a, b, c]) => { setStats(a.data); setUsers(b.data.items); setLogs(c.data.items); }).catch(e => setErr(errMsg(e))); }, []);
  return (
    <main>
      <PageTitle sub={`Logged in as ${user?.email} (${user?.role})`}>{t('admin')} Dashboard</PageTitle>
      <ErrorBox msg={err} />
      {stats && <section className="grid-cards" aria-label="Admin statistics">
        {Object.entries(stats.counts).map(([k, v]) => <article key={k} className="card"><h2 className="font-bold">{k}</h2><p className="text-2xl font-extrabold">{v}</p></article>)}
        <article className="card"><h2 className="font-bold">System ki jankari</h2><p className="text-sm">Database: {stats.database}<br />AI mode: {stats.aiMode}</p></article>
      </section>}
      {users.length > 0 && <section className="card mt-4"><h2 className="font-bold">Upyogkarta / Users</h2>
        <ul className="text-sm grid gap-1 mt-2">{users.map(u => <li key={u.id}>{u.name} — {u.email} <span className="badge">{u.role}</span></li>)}</ul></section>}
      {logs.length > 0 && <section className="card mt-4"><h2 className="font-bold">Audit Logs (recent)</h2>
        <ul className="text-sm grid gap-1 mt-2">{logs.slice(0, 20).map(l => <li key={l.id}>{new Date(l.createdAt).toLocaleString('en-IN')} — {l.action} {l.entity}: {l.summary}</li>)}</ul></section>}
    </main>
  );
}

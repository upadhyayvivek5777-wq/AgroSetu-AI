import { useState, useEffect, useCallback } from 'react';
import api, { errMsg } from '../api.js';
import { useApp } from '../context/AppContext.jsx';
import { PageTitle, Loading, ErrorBox, Empty, Field, Select, inr } from '../components/ui.jsx';

export function Activities() {
  const { t } = useApp(); const [crops, setCrops] = useState([]); const [items, setItems] = useState(null); const [err, setErr] = useState('');
  const [form, setForm] = useState({ cropId: '', type: 'irrigation', date: '', quantity: '', unit: '', notes: '', cost: '' });
  const [exp, setExp] = useState({ cropId: '', category: 'seed', amount: '', notes: '' });
  const [expenses, setExpenses] = useState([]);
  const load = useCallback(() => Promise.all([api.get('/crops'), api.get('/activities'), api.get('/expenses')]).then(([a, b, c]) => { setCrops(a.data.items); setItems(b.data.items); setExpenses(c.data.items); }).catch(e => setErr(errMsg(e))), []);
  useEffect(() => { load(); }, [load]);
  const add = async (e) => { e.preventDefault(); try { await api.post('/activities', { ...form, cost: Number(form.cost) || 0 }); load(); } catch (e2) { setErr(errMsg(e2)); } };
  const addExp = async (e) => { e.preventDefault(); try { await api.post('/expenses', { ...exp, amount: Number(exp.amount) }); setExp({ cropId: '', category: 'seed', amount: '', notes: '' }); load(); } catch (e2) { setErr(errMsg(e2)); } };
  const del = async (id) => { if (!window.confirm('Delete this activity?')) return; try { await api.delete(`/activities/${id}`); load(); } catch (e2) { setErr(errMsg(e2)); } };
  return (
    <main>
      <PageTitle img="/sections/kaam.svg" imgAlt="Khet me kaam karta kisan" sub="Sinchai, khad, spray, observation — sab activity cost ke saath record karein.">{t('activities')}</PageTitle>
      <ErrorBox msg={err} />
      <form className="card grid gap-3 sm:grid-cols-2 mt-3" onSubmit={add}>
        <h2 className="font-bold sm:col-span-2">Kaam jodein / Add Activity</h2>
        <Select id="act-crop" label="Fasal / Crop *" required value={form.cropId} onChange={e => setForm({ ...form, cropId: e.target.value })}><option value="">Fasal chunein / Select crop</option>{crops.map(c => <option key={c.id} value={c.id}>{c.cropName}</option>)}</Select>
        <Select id="act-type" label="Kaam ka prakar / Activity type" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>{['irrigation','fertilizer','treatment','field-preparation','sowing','weeding','observation'].map(x => <option key={x}>{x}</option>)}</Select>
        <Field id="act-date" label="Tareekh / Date" type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
        <Field id="act-cost" label="Kharcha ₹ / Cost ₹" type="number" min="0" value={form.cost} onChange={e => setForm({ ...form, cost: e.target.value })} />
        <Field id="act-notes" label="Note / Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
        <div className="flex items-end"><button className="btn w-full" type="submit">{t('add')} Activity</button></div>
      </form>
      <form className="card grid gap-3 sm:grid-cols-2 mt-4" onSubmit={addExp}>
        <h2 className="font-bold sm:col-span-2">Add Expense / खर्च</h2>
        <Select id="exp-crop" label="Fasal / Crop *" required value={exp.cropId} onChange={e => setExp({ ...exp, cropId: e.target.value })}><option value="">Fasal chunein / Select crop</option>{crops.map(c => <option key={c.id} value={c.id}>{c.cropName}</option>)}</Select>
        <Select id="exp-category" label="Prakar / Category" value={exp.category} onChange={e => setExp({ ...exp, category: e.target.value })}>{['seed','fertilizer','labour','transport','harvest','other'].map(x => <option key={x}>{x}</option>)}</Select>
        <Field id="exp-amount" label="Rakam ₹ / Amount ₹ *" type="number" min="0" required value={exp.amount} onChange={e => setExp({ ...exp, amount: e.target.value })} />
        <Field id="exp-notes" label="Note / Notes" value={exp.notes} onChange={e => setExp({ ...exp, notes: e.target.value })} />
        <button className="btn sm:col-span-2" type="submit">{t('add')} Expense</button>
      </form>
      {expenses.length > 0 && <section className="card mt-4"><h2 className="font-bold">Expenses / Kharch</h2>
        <ul className="grid gap-2 mt-2 text-sm">{expenses.map(x => <li key={x.id} className="flex justify-between gap-2 flex-wrap"><span>{x.date} — {x.category}: <strong>{inr(x.amount)}</strong> {x.notes || ''} {x.isDemo && <span className="badge badge-demo">{t('demo')}</span>}</span>
          <button type="button" className="btn btn-danger" style={{ minHeight: 30, padding: '.15rem .6rem' }} onClick={async () => { if (!window.confirm('Delete this expense? / Ye kharch hataye?')) return; try { await api.delete(`/expenses/${x.id}`); load(); } catch (e2) { setErr(errMsg(e2)); } }}>{t('delete')}</button></li>)}</ul></section>}
      {items === null ? <div className="mt-4"><Loading /></div> : items.length === 0 ? <div className="mt-4"><Empty /></div> : (
        <section className="grid-cards mt-4" aria-label="Activities">
          {items.map(a => <article key={a.id} className="card"><h2 className="font-bold capitalize">{a.type} {a.isDemo && <span className="badge badge-demo">{t('demo')}</span>}</h2>
            <p className="text-sm text-gray-600">{a.date} · Cost {inr(a.cost)}</p><p className="text-sm">{a.notes}</p>
            <button type="button" className="btn btn-danger mt-2" onClick={() => del(a.id)}>{t('delete')}</button></article>)}
        </section>)}
    </main>
  );
}

export function HarvestSale() {
  const { t } = useApp(); const [crops, setCrops] = useState([]); const [harvests, setHarvests] = useState(null); const [sales, setSales] = useState([]);
  const [err, setErr] = useState(''); const [msg, setMsg] = useState('');
  const [hForm, setHForm] = useState({ cropId: '', quantity: '', unit: 'quintal', date: '', quality: '', grade: '' });
  const [sForm, setSForm] = useState({ harvestId: '', buyer: '', quantity: '', rate: '', deductions: '', transportCost: '', date: '' });
  const load = useCallback(() => Promise.all([api.get('/crops'), api.get('/harvests'), api.get('/sales')])
    .then(([a, b, c]) => { setCrops(a.data.items); setHarvests(b.data.items); setSales(c.data.items); }).catch(e => setErr(errMsg(e))), []);
  useEffect(() => { load(); }, [load]);
  const addHarvest = async (e) => { e.preventDefault(); setErr(''); try { await api.post('/harvests', { ...hForm, quantity: Number(hForm.quantity) }); load(); } catch (e2) { setErr(errMsg(e2)); } };
  const addSale = async (e) => { e.preventDefault(); setErr(''); setMsg('');
    try { const r = await api.post('/sales', { ...sForm, quantity: Number(sForm.quantity), rate: Number(sForm.rate), deductions: Number(sForm.deductions) || 0, transportCost: Number(sForm.transportCost) || 0 });
      setMsg(`Sale saved. Gross = ${inr(r.data.item.gross)}. Remaining quantity: ${r.data.remainingQuantity}`); load(); }
    catch (e2) { setErr(errMsg(e2)); } };
  const grossPreview = Number(sForm.quantity || 0) * Number(sForm.rate || 0);
  return (
    <main>
      <PageTitle img="/sections/katai.svg" imgAlt="Katai ki fasal aur bikri" sub="Partial sale chalega. Harvest se zyada bechna system rok dega. Gross = quantity × rate.">{t('harvest')}</PageTitle>
      <ErrorBox msg={err} />{msg && <p className="card success-box mt-2" role="status">{msg}</p>}
      <form className="card grid gap-3 sm:grid-cols-2 mt-3" onSubmit={addHarvest}>
        <h2 className="font-bold sm:col-span-2">Record Harvest / कटाई</h2>
        <Select id="har-crop" label="Fasal / Crop *" required value={hForm.cropId} onChange={e => setHForm({ ...hForm, cropId: e.target.value })}><option value="">Fasal chunein / Select crop</option>{crops.map(c => <option key={c.id} value={c.id}>{c.cropName}</option>)}</Select>
        <Field id="har-qty" label="Matra / Quantity *" type="number" min="0" step="any" required value={hForm.quantity} onChange={e => setHForm({ ...hForm, quantity: e.target.value })} />
        <Select id="har-unit" label="Ikai / Unit" value={hForm.unit} onChange={e => setHForm({ ...hForm, unit: e.target.value })}><option>quintal</option><option>kg</option><option>ton</option></Select>
        <Field id="har-date" label="Katai ki tareekh / Harvest date" type="date" value={hForm.date} onChange={e => setHForm({ ...hForm, date: e.target.value })} />
        <Field id="har-grade" label="Guna / Quality grade" value={hForm.grade} onChange={e => setHForm({ ...hForm, grade: e.target.value })} />
        <div className="flex items-end"><button className="btn w-full" type="submit">{t('add')} Harvest</button></div>
      </form>
      {harvests === null ? <div className="mt-4"><Loading /></div> : harvests.length === 0 ? <div className="mt-4"><Empty /></div> : (
        <section className="grid-cards mt-4" aria-label="Harvests">
          {harvests.map(h => <article key={h.id} className="card"><h2 className="font-bold">{h.cropName} {h.isDemo && <span className="badge badge-demo">{t('demo')}</span>}</h2>
            <p className="text-sm">Harvest: {h.quantity} {h.unit} · Sold: {h.soldQuantity} · <strong>Remaining: {h.remainingQuantity} {h.unit}</strong></p>
            <p className="text-sm text-gray-600">{h.date} · Grade {h.grade || '-'}</p>
            {h.quantity > 0 && h.remainingQuantity / h.quantity <= 0.25 && <p><span className="badge badge-warn">Kam bacha hai / Low stock</span></p>}
            <button type="button" className="btn btn-danger mt-2" onClick={async () => { if (!window.confirm('Delete this harvest? Its sales will also be deleted. / Harvest hataye? Uski sales bhi delete hongi.')) return; try { await api.delete(`/harvests/${h.id}`); load(); } catch (e2) { setErr(errMsg(e2)); } }}>{t('delete')} Harvest</button></article>)}
        </section>)}
      <form className="card grid gap-3 sm:grid-cols-2 mt-4" onSubmit={addSale}>
        <h2 className="font-bold sm:col-span-2">Record Sale / बिक्री</h2>
        <Select id="sale-harvest" label="Katai / Harvest *" required value={sForm.harvestId} onChange={e => setSForm({ ...sForm, harvestId: e.target.value })}>
          <option value="">Katai chunein / Select harvest</option>{(harvests || []).map(h => <option key={h.id} value={h.id}>{h.cropName} — remaining {h.remainingQuantity} {h.unit}</option>)}
        </Select>
        <Field id="sale-buyer" label="Buyer / Mandi name *" required value={sForm.buyer} onChange={e => setSForm({ ...sForm, buyer: e.target.value })} />
        <Field id="sale-qty" label="Bechi matra / Quantity sold *" type="number" min="0" step="any" required value={sForm.quantity} onChange={e => setSForm({ ...sForm, quantity: e.target.value })} />
        <Field id="sale-rate" label="Rate ₹ per ikai / Rate ₹ per unit *" type="number" min="0" step="any" required value={sForm.rate} onChange={e => setSForm({ ...sForm, rate: e.target.value })} />
        <Field id="sale-deductions" label="Katauti ₹ / Deductions ₹" type="number" min="0" value={sForm.deductions} onChange={e => setSForm({ ...sForm, deductions: e.target.value })} />
        <Field id="sale-transport" label="Dhulai kharcha ₹ / Transport cost ₹" type="number" min="0" value={sForm.transportCost} onChange={e => setSForm({ ...sForm, transportCost: e.target.value })} />
        <p className="sm:col-span-2 text-sm">Gross preview: <strong>{inr(grossPreview)}</strong> (quantity × rate)</p>
        <button className="btn sm:col-span-2" type="submit">{t('add')} Sale</button>
      </form>
      {sales.length > 0 && <section className="card mt-4"><h2 className="font-bold">Bikri ka hisaab / Sales History</h2>
        <ul className="text-sm grid gap-2 mt-2">{sales.map(s => <li key={s.id} className="flex justify-between gap-2 flex-wrap"><span>{s.date} — {s.quantity} {s.unit} @ {inr(s.rate)} = <strong>{inr(s.gross)}</strong> to {s.buyer} {s.isDemo && <span className="badge badge-demo">{t('demo')}</span>}</span>
          <button type="button" className="btn btn-danger" style={{ minHeight: 30, padding: '.15rem .6rem' }} onClick={async () => { if (!window.confirm('Delete this sale? / Ye sale hataye?')) return; try { await api.delete(`/sales/${s.id}`); load(); } catch (e2) { setErr(errMsg(e2)); } }}>{t('delete')}</button></li>)}</ul></section>}
    </main>
  );
}

export function Finance() {
  const { t } = useApp(); const [data, setData] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { api.get('/finance/summary').then(r => setData(r.data)).catch(e => setErr(errMsg(e))); }, []);
  if (err) return <main><PageTitle>{t('finance')}</PageTitle><ErrorBox msg={err} /></main>;
  if (!data) return <main><PageTitle>{t('finance')}</PageTitle><Loading /></main>;
  const s = data.summary;
  const rows = [['Total harvest quantity', s.totalHarvestQuantity], ['Total sold quantity', s.totalSoldQuantity], ['Remaining quantity', s.remainingQuantity], ['Gross revenue', inr(s.grossRevenue)], ['Total expenses (activity + expense)', inr(s.totalExpenses)], ['Transport expenses', inr(s.transportExpenses)], ['Deductions', inr(s.deductions)], ['Estimated net return', inr(s.estimatedNetReturn)]];
  return (
    <main>
      <PageTitle img="/sections/hisaab.svg" imgAlt="Hisaab kitab aur paisa" sub={s.note}>{t('finance')}</PageTitle>
      <section className="grid-cards" aria-label="Financial summary">
        {rows.map(([h, v]) => <article key={h} className="card"><h2 className="font-bold text-leaf-900">{h}</h2><p className="text-2xl font-extrabold mt-1">{v}</p></article>)}
      </section>
      <section className="card mt-4"><h2 className="font-bold">Hisaab ka tareeka / Formula</h2>
        <p className="text-sm mt-1">Gross Sale Value = Quantity × Selling Rate<br />Estimated Net Return = Gross − Recorded Expenses − Transport − Deductions</p></section>
    </main>
  );
}

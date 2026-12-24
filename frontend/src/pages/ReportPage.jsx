import { useState, useEffect, useCallback } from 'react';
import api, { errMsg } from '../api.js';
import { useApp } from '../context/AppContext.jsx';
import { PageTitle, Loading, ErrorBox, Empty, Select, inr, BarChart, Avatar } from '../components/ui.jsx';

async function downloadCsv(path, filename, setErr) {
  try {
    const r = await api.get(path, { params: { format: 'csv' }, responseType: 'blob' });
    const url = URL.createObjectURL(r.data);
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  } catch (e) { setErr(errMsg(e)); }
}

export function Report() {
  const { t, user } = useApp();
  const [data, setData] = useState(null); const [crops, setCrops] = useState([]);
  const [cropId, setCropId] = useState(''); const [cropReport, setCropReport] = useState(null);
  const [err, setErr] = useState('');
  const load = useCallback(() => Promise.all([api.get('/reports/finance'), api.get('/crops')])
    .then(([a, b]) => { setData(a.data.report); setCrops(b.data.items); }).catch(e => setErr(errMsg(e))), []);
  useEffect(() => { load(); }, [load]);
  const loadCrop = async (id) => { setCropId(id); setCropReport(null); if (!id) return;
    try { const r = await api.get(`/reports/crop/${id}`); setCropReport(r.data.report); } catch (e) { setErr(errMsg(e)); } };
  if (err && !data) return <main><PageTitle>{t('report')}</PageTitle><ErrorBox msg={err} /></main>;
  if (!data) return <main><PageTitle>{t('report')}</PageTitle><Loading /></main>;
  const s = data.summary;
  const rows = [['Total harvest', s.totalHarvestQuantity], ['Total sold', s.totalSoldQuantity], ['Remaining', s.remainingQuantity],
    ['Gross revenue', inr(s.grossRevenue)], ['Expenses', inr(s.totalExpenses)], ['Transport', inr(s.transportExpenses)],
    ['Deductions', inr(s.deductions)], ['Estimated net return', inr(s.estimatedNetReturn)]];
  return (
    <main>
      <PageTitle sub="Finance aur crop report — print ya CSV download karein. Hisaab finance dashboard jaisa hi hai.">{t('report')} — AgroSetu AI</PageTitle>
      <ErrorBox msg={err} />
      <div className="flex gap-2 flex-wrap mb-4 no-print">
        <button className="btn" type="button" onClick={() => window.print()}>🖨️ {t('printReport')}</button>
        <button className="btn btn-secondary" type="button" onClick={() => downloadCsv('/reports/finance', 'agrosetu-finance-report.csv', setErr)}>⬇️ {t('downloadCsv')}</button>
      </div>
      <section className="print-area card" aria-label="Finance report">
        <div className="flex items-center gap-3"><Avatar name={user?.name} />
          <div><h2 className="font-bold text-lg">🌱 AgroSetu AI Finance Report</h2>
          <p className="text-sm text-gray-600">{data.farmer} · {new Date(data.generatedAt).toLocaleString('en-IN')}</p></div></div>
        <table className="table mt-3"><tbody>
          {rows.map(([h, v]) => <tr key={h}><th scope="row">{h}</th><td>{v}</td></tr>)}
        </tbody></table>
        <p className="text-xs text-gray-500 mt-2">{s.note}</p>
        <div className="mt-4"><BarChart data={[
          { label: 'Gross revenue', value: s.grossRevenue },
          { label: 'Expenses+transport', value: s.totalExpenses + s.transportExpenses },
          { label: 'Deductions', value: s.deductions },
          { label: 'Net return', value: s.estimatedNetReturn }]} /></div>
        <h3 className="font-bold mt-4">Katai / Harvests</h3>
        {data.harvests.length ? <table className="table"><thead><tr><th>Tareekh / Date</th><th>Fasal / Crop</th><th>Matra / Quantity</th><th>Guna / Grade</th></tr></thead>
          <tbody>{data.harvests.map(h => <tr key={h.id}><td>{h.date}</td><td>{h.cropName}</td><td>{h.quantity} {h.unit}</td><td>{h.grade || '-'}</td></tr>)}</tbody></table> : <Empty />}
        <h3 className="font-bold mt-4">Bikri / Sales</h3>
        {data.sales.length ? <table className="table"><thead><tr><th>Tareekh / Date</th><th>Kharidne wala / Buyer</th><th>Matra / Qty</th><th>Rate</th><th>Kul rakam / Gross</th></tr></thead>
          <tbody>{data.sales.map(x => <tr key={x.id}><td>{x.date}</td><td>{x.buyer}</td><td>{x.quantity} {x.unit}</td><td>{inr(x.rate)}</td><td>{inr(x.gross)}</td></tr>)}</tbody></table> : <Empty />}
        <h3 className="font-bold mt-4">Kharcha / Expenses</h3>
        {data.expenses.length ? <table className="table"><thead><tr><th>Tareekh / Date</th><th>Prakar / Category</th><th>Rakam / Amount</th></tr></thead>
          <tbody>{data.expenses.map(x => <tr key={x.id}><td>{x.date}</td><td>{x.category}</td><td>{inr(x.amount)}</td></tr>)}</tbody></table> : <Empty />}
      </section>
      <section className="card mt-4 no-print">
        <h2 className="font-bold">Crop Report / Fasal Report</h2>
        <div className="grid gap-3 sm:grid-cols-2 mt-2">
          <Select id="report-crop" label="Crop select karein" value={cropId} onChange={e => loadCrop(e.target.value)}>
            <option value="">Fasal chunein / Select crop</option>{crops.map(c => <option key={c.id} value={c.id}>{c.cropName} ({c.stage})</option>)}
          </Select>
          <div className="flex items-end gap-2">
            <button className="btn btn-secondary" type="button" disabled={!cropId} onClick={() => downloadCsv(`/reports/crop/${cropId}`, 'agrosetu-crop-report.csv', setErr)}>⬇️ Crop {t('downloadCsv')}</button>
            <button className="btn" type="button" disabled={!cropReport} onClick={() => window.print()}>🖨️ {t('printReport')}</button>
          </div>
        </div>
      </section>
      {cropReport && (
        <section className="print-area card mt-4" aria-label="Crop report">
          <h2 className="font-bold text-lg">🌾 {cropReport.crop.cropName} — Crop Report</h2>
          <p className="text-sm text-gray-600">{cropReport.crop.season} · Stage {cropReport.crop.stage} · {new Date(cropReport.generatedAt).toLocaleString('en-IN')}</p>
          <table className="table mt-3"><tbody>
            <tr><th scope="row">Harvest</th><td>{cropReport.summary.totalHarvestQuantity}</td></tr>
            <tr><th scope="row">Sold</th><td>{cropReport.summary.totalSoldQuantity}</td></tr>
            <tr><th scope="row">Remaining</th><td>{cropReport.summary.remainingQuantity}</td></tr>
            <tr><th scope="row">Gross revenue</th><td>{inr(cropReport.summary.grossRevenue)}</td></tr>
            <tr><th scope="row">Costs</th><td>{inr(cropReport.summary.totalExpenses)}</td></tr>
            <tr><th scope="row">Estimated net return</th><td>{inr(cropReport.summary.estimatedNetReturn)}</td></tr>
          </tbody></table>
          <h3 className="font-bold mt-3">🧪 {t('nutrientKami')}</h3>
          <ul className="text-sm grid gap-1 mt-1">{cropReport.nutrientDeficiency.map((n, i) => <li key={i}><strong>{n.nutrient}:</strong> {n.level} — {n.message}</li>)}</ul>
        </section>)}
    </main>
  );
}

import { useState, useEffect, useCallback, useRef } from 'react';
import api, { errMsg } from '../api.js';
import { useApp } from '../context/AppContext.jsx';
import { Link } from 'react-router-dom';
import { PageTitle, Loading, ErrorBox, Empty, Field, Select, ConfirmDialog } from '../components/ui.jsx';

export function SoilWeather() {
  const { t } = useApp(); const [fields, setFields] = useState([]); const [crops, setCrops] = useState([]); const [farms, setFarms] = useState([]);
  const [soil, setSoil] = useState(null); const [weather, setWeather] = useState(null); const [err, setErr] = useState(''); const [wErr, setWErr] = useState('');
  const [form, setForm] = useState({ fieldId: '', cropId: '', ph: '', moisture: '', nitrogen: '', phosphorus: '', potassium: '', temperature: '', soilType: '' });
  const [farmId, setFarmId] = useState('');
  const load = useCallback(() => Promise.all([api.get('/fields'), api.get('/crops'), api.get('/farms'), api.get('/soil')])
    .then(([a, b, c, d]) => { setFields(a.data.items); setCrops(b.data.items); setFarms(c.data.items); setSoil(d.data.items);
      const first = c.data.items.find(f => f.latitude && f.longitude) || c.data.items[0];
      if (first) setFarmId(prev => prev || first.id); }).catch(e => setErr(errMsg(e))), []);
  useEffect(() => { load(); }, [load]);
  const addSoil = async (e) => { e.preventDefault(); setErr('');
    try { await api.post('/soil', form); load(); } catch (e2) { setErr(errMsg(e2)); } };
  const getWeather = async () => { setWErr(''); setWeather(null);
    try { const r = await api.get('/weather', { params: { farmId } }); setWeather(r.data.weather); }
    catch (e2) { setWErr(errMsg(e2)); } };
  return (
    <main>
      <PageTitle sub="Mitti ki jaankari soil health card se bharein. Mausam farm ki jagah ka asli wala dikhega.">{t('soilWeather')}</PageTitle>
      <ErrorBox msg={err} />
      <section className="card mt-3">
        <h2 className="font-bold">🌦️ Weather / मौसम</h2>
        <div className="grid gap-3 sm:grid-cols-2 mt-2">
          <Select id="weather-farm" label="Farm chunein (location wala)" value={farmId} onChange={e => setFarmId(e.target.value)}>
            <option value="">Khet chunein / Select farm</option>{farms.map(f => <option key={f.id} value={f.id}>{f.name}{f.district ? ` (${f.district})` : ''}{f.latitude && f.longitude ? '' : ' — location nahi hai'}</option>)}
          </Select>
          <div className="flex items-end"><button className="btn w-full" type="button" disabled={!farmId} onClick={getWeather}>Asli mausam dekhein / Get live weather</button></div>
        </div>
        {farms.length === 0 && <p className="text-sm mt-2" role="status">Pehle khet jodo, fir mausam chalega. <Link className="underline font-bold" to="/farms">1. Khet jodo →</Link></p>}
        {farms.length > 0 && !farmId && <p className="text-sm mt-2" role="status">Upar khet chunein, fir Asli mausam wala button chalega.</p>}
        {farmId && farms.find(f => f.id === farmId) && !(farms.find(f => f.id === farmId).latitude && farms.find(f => f.id === farmId).longitude) && <p className="text-sm mt-2" role="status">Is khet ki location nahi hai. Khet page par 📍 Meri location lo dabao, fir asli mausam aayega. <Link className="underline font-bold" to="/farms">Khet page kholo →</Link></p>}
        <ErrorBox msg={wErr} />
        {weather && <div className="mt-3">
          <p className="text-lg">🌡️ {weather.temperature}°C · 💧 Humidity {weather.humidity}% · 🌧️ Rain {weather.rainfall} mm · 💨 Wind {weather.windSpeed} km/h</p>
          <p className="text-xs text-gray-500">Source: {weather.source} · {new Date(weather.fetchedAt).toLocaleString('en-IN')}</p>
          <div className="weather-grid mt-3">{(weather.forecast || []).map(d => (
            <article key={d.date} className="weather-day"><h3 className="font-bold text-sm">{new Date(d.date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</h3>
              <p className="text-lg font-extrabold">{d.maxTemp}°C</p><p className="text-sm text-gray-600">Min {d.minTemp}°C</p>
              <p className="text-sm">🌧️ {d.rainfall} mm</p></article>))}</div>
        </div>}
      </section>
      <form className="card grid gap-3 sm:grid-cols-2 mt-4" onSubmit={addSoil}>
        <h2 className="font-bold sm:col-span-2">Add Soil Reading / मिट्टी की जानकारी</h2>
        <Select id="soil-field" label="Plot / Field *" required value={form.fieldId} onChange={e => setForm({ ...form, fieldId: e.target.value })}>
          <option value="">Plot chunein / Select field</option>{fields.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
        </Select>
        <Select id="soil-crop" label="Fasal / Crop (optional)" value={form.cropId} onChange={e => setForm({ ...form, cropId: e.target.value })}>
          <option value="">Fasal chunein / Select crop</option>{crops.map(c => <option key={c.id} value={c.id}>{c.cropName}</option>)}
        </Select>
        <Field id="soil-ph" label="Soil pH (0–14)" type="number" step="0.1" min="0" max="14" value={form.ph} onChange={e => setForm({ ...form, ph: e.target.value })} />
        <Field id="soil-moisture" label="Nami / Moisture %" type="number" min="0" max="100" value={form.moisture} onChange={e => setForm({ ...form, moisture: e.target.value })} />
        <Field id="soil-n" label="Nitrogen N (kg/ha)" type="number" min="0" value={form.nitrogen} onChange={e => setForm({ ...form, nitrogen: e.target.value })} />
        <Field id="soil-p" label="Phosphorus P (kg/ha)" type="number" min="0" value={form.phosphorus} onChange={e => setForm({ ...form, phosphorus: e.target.value })} />
        <Field id="soil-k" label="Potassium K (kg/ha)" type="number" min="0" value={form.potassium} onChange={e => setForm({ ...form, potassium: e.target.value })} />
        <Field id="soil-temp" label="Mitti ka tapman / Soil temperature °C" type="number" step="0.1" value={form.temperature} onChange={e => setForm({ ...form, temperature: e.target.value })} />
        <button className="btn sm:col-span-2" type="submit">{t('save')} Soil Reading</button>
      </form>
      {soil === null ? <div className="mt-4"><Loading /></div> : soil.length === 0 ? <div className="mt-4"><Empty /></div> : (
        <section className="grid-cards mt-4" aria-label="Soil readings">
          {soil.map(s => <article key={s.id} className="card"><h2 className="font-bold">Soil Reading {s.isDemo && <span className="badge badge-demo">{t('demo')}</span>}</h2>
            <p className="text-sm">pH {s.ph ?? '-'} · Moisture {s.moisture ?? '-'}% · N {s.nitrogen ?? '-'} · P {s.phosphorus ?? '-'} · K {s.potassium ?? '-'} · Temp {s.temperature ?? '-'}°C</p>
            <p className="text-xs text-gray-500">{s.source} · {s.recordedAt ? new Date(s.recordedAt).toLocaleString('en-IN') : ''}</p>
            <button type="button" className="btn btn-danger mt-2" onClick={async () => { if (!window.confirm('Delete this soil reading? / Ye soil record hataye?')) return; try { await api.delete(`/soil/${s.id}`); load(); } catch (e2) { setErr(errMsg(e2)); } }}>{t('delete')}</button></article>)}
        </section>)}
    </main>
  );
}

export function AiPage() {
  const { t } = useApp(); const [crops, setCrops] = useState([]); const [cropId, setCropId] = useState('');
  const [observation, setObservation] = useState(''); const [imageDataUrl, setImageDataUrl] = useState(''); const [fileName, setFileName] = useState('');
  const [result, setResult] = useState(null); const [diagnoses, setDiagnoses] = useState([]);
  const [recs, setRecs] = useState([]); const [chat, setChat] = useState([]); const [message, setMessage] = useState('');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [photoSource, setPhotoSource] = useState('upload'); const [cameraOn, setCameraOn] = useState(false);
  const [confirm, setConfirm] = useState(null); const videoRef = useRef(null); const streamRef = useRef(null);
  const load = useCallback(() => Promise.all([api.get('/crops'), api.get('/ai/diagnoses'), api.get('/recommendations'), api.get('/ai/chat/history')])
    .then(([a, b, c, d]) => { setCrops(a.data.items); setDiagnoses(b.data.items); setRecs(c.data.items);
      setChat(d.data.items.map(m => ({ id: m.id, from: m.from, text: m.text, demo: m.mode === 'demo' }))); }).catch(e => setErr(errMsg(e))), []);
  useEffect(() => { load(); }, [load]);
  const onFile = (e) => { const f = e.target.files[0]; if (!f) return; setFileName(f.name); setPhotoSource('upload');
    const reader = new FileReader(); reader.onload = () => setImageDataUrl(reader.result); reader.readAsDataURL(f); };
  const stopCamera = () => { if (streamRef.current) streamRef.current.getTracks().forEach(tr => tr.stop()); streamRef.current = null; setCameraOn(false); };
  const startCamera = async () => { setErr('');
    if (!navigator.mediaDevices?.getUserMedia) { setErr('Camera is browser me available nahi hai. Photo upload karo.'); return; }
    try { const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      streamRef.current = stream; setCameraOn(true);
      setTimeout(() => { if (videoRef.current) videoRef.current.srcObject = stream; }, 50);
    } catch { setErr('Camera permission nahi mili. Permission dein ya photo upload karo.'); } };
  const capturePhoto = () => { const v = videoRef.current; if (!v) return;
    const canvas = document.createElement('canvas'); canvas.width = v.videoWidth || 640; canvas.height = v.videoHeight || 480;
    canvas.getContext('2d').drawImage(v, 0, 0);
    setImageDataUrl(canvas.toDataURL('image/jpeg', 0.85)); setFileName('camera-photo.jpg'); setPhotoSource('camera'); stopCamera(); };
  const removePhoto = () => { setImageDataUrl(''); setFileName(''); };
  const analyze = async (e) => { e.preventDefault(); setBusy(true); setErr('');
    try { const r = await api.post('/ai/analyze-image', { cropId: cropId || undefined, observation, imageDataUrl, fileName, source: photoSource }); setResult(r.data.diagnosis); load(); }
    catch (e2) { setErr(errMsg(e2)); } finally { setBusy(false); } };
  const generate = async () => { if (!cropId) { setErr('Pehle crop select karein'); return; } setBusy(true); setErr('');
    try { await api.post('/recommendations/generate', { cropId }); load(); } catch (e2) { setErr(errMsg(e2)); } finally { setBusy(false); } };
  const setStatus = async (id, status) => { try { await api.patch(`/recommendations/${id}`, { status }); load(); } catch (e2) { setErr(errMsg(e2)); } };
  const sendChat = async (e) => { e.preventDefault(); if (!message.trim()) return;
    const q = message; setMessage(''); setChat(c => [...c, { from: 'you', text: q }]);
    try { const r = await api.post('/ai/chat', { message: q, cropId: cropId || undefined });
      setChat(c => [...c.slice(0, -1), { id: r.data.messageIds?.user, from: 'you', text: q }, { id: r.data.messageIds?.ai, from: 'ai', text: r.data.answer, demo: r.data.isDemo }]); }
    catch (e2) { setErr(errMsg(e2)); } };
  const deleteChatMsg = async (id) => { try { if (id) await api.delete(`/ai/chat/messages/${id}`); setChat(c => c.filter(m => m.id !== id)); } catch (e2) { setErr(errMsg(e2)); } };
  const clearChat = async () => { try { await api.delete('/ai/chat/history'); setChat([]); } catch (e2) { setErr(errMsg(e2)); } };
  const deleteDiagnosis = async (id) => { try { await api.delete(`/ai/diagnoses/${id}`); if (result?.id === id) setResult(null); load(); } catch (e2) { setErr(errMsg(e2)); } };
  const deleteRec = async (id) => { try { await api.delete(`/recommendations/${id}`); load(); } catch (e2) { setErr(errMsg(e2)); } };
  const speak = (text) => { if ('speechSynthesis' in window) { const u = new SpeechSynthesisUtterance(text); u.lang = 'hi-IN'; window.speechSynthesis.speak(u); } };
  const voiceInput = () => { const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setErr('Voice input is not supported in this browser. Type your question.'); return; }
    const rec = new SR(); rec.lang = 'hi-IN'; rec.onresult = (e) => setMessage(e.results[0][0].transcript); rec.start(); };
  return (
    <main>
      <PageTitle sub="AI salah hai, guarantee nahi. Chemical dosage AI nahi dega — local expert se confirm karein.">{t('ai')}</PageTitle>
      <ErrorBox msg={err} />
      <div className="card mt-3">
        <Select id="ai-crop" label="Crop select karein" value={cropId} onChange={e => setCropId(e.target.value)}>
          <option value="">Fasal chunein / Select crop</option>{crops.map(c => <option key={c.id} value={c.id}>{c.cropName} ({c.stage})</option>)}
        </Select>
      </div>
      <form className="card grid gap-3 mt-4" onSubmit={analyze}>
        <h2 className="font-bold">📷 {t('diseaseCheck')} / Bimari Jaanch — Crop Photo Analysis</h2>
        <p className="text-sm text-gray-600">Photo kheecho ya photo upload karo — bimari aur khad ki kami ki jaanch hogi. Camera sirf aapke button dabane aur permission dene par chalega.</p>
        <div className="flex gap-2 flex-wrap">
          {!cameraOn
            ? <button className="btn" type="button" onClick={startCamera}>📸 {t('photoTake')} / Photo Kheecho</button>
            : <><button className="btn" type="button" onClick={capturePhoto}>📸 Photo le lo / Capture</button>
              <button className="btn btn-secondary" type="button" onClick={stopCamera}>{t('cancel')} Camera</button></>}
        </div>
        {cameraOn && <video ref={videoRef} autoPlay playsInline muted aria-label="Camera preview" style={{ maxWidth: 420, width: '100%', borderRadius: 12 }} />}
        <div><label className="label" htmlFor="ai-photo">{t('photoUpload')} / Photo Upload Karo</label><input id="ai-photo" className="input" type="file" accept="image/*" capture="environment" onChange={onFile} /></div>
        {imageDataUrl && <div>
          <img src={imageDataUrl} alt="Crop photo preview" style={{ maxWidth: 260, borderRadius: 12 }} />
          <p className="text-xs text-gray-500 mt-1">{fileName} · {photoSource === 'camera' ? 'Camera photo' : 'Uploaded photo'}</p>
          <div className="flex gap-2 mt-2 flex-wrap">
            <button className="btn btn-secondary" type="button" onClick={startCamera}>🔄 Retake / Fir photo kheecho</button>
            <button className="btn btn-danger" type="button" onClick={removePhoto}>{t('delete')} Photo</button>
          </div></div>}
        <Field id="ai-observation" label="Observation — patte peele, daag, keeda jo dikha likhein" value={observation} onChange={e => setObservation(e.target.value)} />
        <button className="btn" type="submit" disabled={busy}>{busy ? t('loading') : 'Analyze / जाँच करें'}</button>
      </form>
      {result && <section className="card mt-4" aria-label="AI result">
        <h2 className="font-bold">AI Result <span className={result.mode === 'demo' ? 'badge badge-demo' : 'badge'}>{result.mode === 'demo' ? 'Demo mode' : 'Gemini AI'}</span></h2>
        <h3 className="font-semibold mt-3">👀 Dikhne wale lakshan / Visible Symptoms</h3>
        <ul className="list-disc pl-5 text-sm grid gap-1 mt-1">{(result.result.observations || []).map((o, i) => <li key={i}>{o}</li>)}</ul>
        <h3 className="font-semibold mt-3">🦠 Bimari / Keeda ki sambhavna / Disease-Pest Possibility</h3>
        <ul className="list-disc pl-5 text-sm grid gap-1 mt-1">{(result.result.possibleIssues || []).map((o, i) => <li key={i}>{o}</li>)}</ul>
        <h3 className="font-semibold mt-3">🧪 {t('nutrientKami')} / Khad ki Kami (Nitrogen-Urea, Phosphorus, Potassium)</h3>
        {(result.result.nutrientDeficiency || []).length
          ? <ul className="grid gap-1 mt-1 text-sm">{result.result.nutrientDeficiency.map((n, i) => <li key={i}><span className={n.level === 'low' || n.level === 'high' ? 'badge badge-warn' : 'badge'}>{n.nutrient}: {n.level}{n.value != null ? ` (${n.value} ${n.unit || ''})` : ''}</span> {n.message}</li>)}</ul>
          : <p className="text-sm">Soil NPK reading add karein to khad ki kami pata chalegi.</p>}
        {result.result.sections?.khadGuidance && <p className="text-sm mt-2">🌱 <strong>Khad guidance:</strong> {result.result.sections.khadGuidance}</p>}
        <p className="text-sm mt-2"><strong>Confidence / Bharosa:</strong> {result.result.confidence}</p>
        <p className="text-sm"><strong>Next inspection:</strong> {result.result.nextInspection}</p>
        <ul className="list-disc pl-5 text-sm grid gap-1 mt-1">{(result.result.suggestions || []).map((o, i) => <li key={i}>{o}</li>)}</ul>
        <p className="text-xs text-gray-600 mt-2">{result.result.limitations}</p>
        <button className="btn btn-secondary mt-2" type="button" onClick={() => speak((result.result.observations || []).join('. '))}>🔊 Suniye</button>
      </section>}
      <section className="card mt-4">
        <h2 className="font-bold">💡 Recommendations / सलाह</h2>
        <button className="btn mt-2" type="button" disabled={busy} onClick={generate}>Generate recommendations (crop + soil + weather)</button>
        {recs.length === 0 ? <div className="mt-3"><Empty /></div> : <ul className="grid gap-3 mt-3">
          {recs.map(r => <li key={r.id} className="card"><strong>{r.title}</strong> <span className="badge">{r.category}</span> <span className="badge">{r.priority}</span> <span className="badge">{r.status}</span>
            <p className="text-sm mt-1">{r.explanation}</p><p className="text-xs text-gray-500">Reason: {r.reason}</p>
            <div className="flex gap-2 mt-2 flex-wrap">
              <button className="btn btn-secondary" type="button" onClick={() => setStatus(r.id, 'accepted')}>Manzoor / Accept</button>
              <button className="btn" type="button" onClick={() => setStatus(r.id, 'completed')}>Ho gaya / Completed</button>
              <button className="btn btn-secondary" type="button" onClick={() => setStatus(r.id, 'dismissed')}>Chhod dein / Dismiss</button>
              <button className="btn btn-danger" type="button" onClick={() => setConfirm({ title: 'Delete recommendation?', message: r.title, action: () => deleteRec(r.id) })}>{t('delete')}</button>
            </div></li>)}
        </ul>}
      </section>
      <section className="card mt-4">
        <h2 className="font-bold">💬 AI Farming Assistant / AI सहायक</h2>
        <div className="grid gap-2 mt-2" aria-live="polite">
          {chat.map((m, i) => <div key={m.id || i} className="chat-bubble card" style={{ background: m.from === 'you' ? '#e0f0d0' : '#fff' }}>
            <p><strong>{m.from === 'you' ? 'You' : 'AgroSetu AI'}{m.demo ? ' (Demo)' : ''}:</strong> {m.text}</p>
            <button className="btn btn-danger mt-1" style={{ minHeight: 30, padding: '.15rem .6rem' }} type="button" aria-label="Delete this message" onClick={() => deleteChatMsg(m.id)}>{t('delete')} message</button></div>)}
          {chat.length > 0 && <button className="btn btn-danger" type="button" onClick={() => setConfirm({ title: 'Clear all chat?', message: 'Saari chat history delete ho jayegi.', action: clearChat })}>Clear chat / Saari chat delete karein</button>}
          {chat.length === 0 && <p className="text-sm text-gray-600">Poochhein: "sinchai kab karu?", "mandi hisaab kaise hoga?", "patte peele ho rahe hain"</p>}
        </div>
        <form className="flex gap-2 mt-3" onSubmit={sendChat}>
          <div className="flex-1"><label className="label" htmlFor="chat-message">Your question / आपका सवाल</label>
            <input id="chat-message" className="input" value={message} onChange={e => setMessage(e.target.value)} placeholder="Hindi ya English me poochhein" /></div>
          <div className="flex items-end gap-2"><button className="btn btn-secondary" type="button" onClick={voiceInput} aria-label="Voice input">🎤</button><button className="btn" type="submit">Bhejein / Send</button></div>
        </form>
      </section>
      {diagnoses.length > 0 && <section className="card mt-4"><h2 className="font-bold">Analysis History ({diagnoses.length})</h2>
        <ul className="text-sm grid gap-2 mt-2">{diagnoses.slice(0, 10).map(d => (
          <li key={d.id} className="flex items-center gap-3 flex-wrap">
            {d.thumbnail ? <img className="thumb" src={d.thumbnail} alt="Crop analysis thumbnail" /> : <span className="avatar" aria-hidden="true">🌿</span>}
            <span>{new Date(d.createdAt).toLocaleString('en-IN')} — {d.mode} mode {d.reviewedBy ? `· Reviewed by ${d.reviewedBy}` : ''}</span>
            <button className="btn btn-danger" style={{ minHeight: 32, padding: '.2rem .6rem' }} type="button" onClick={() => setConfirm({ title: 'Delete analysis?', message: 'Ye AI analysis history se delete ho jayega.', action: () => deleteDiagnosis(d.id) })}>{t('delete')}</button>
          </li>))}</ul></section>}
      <ConfirmDialog open={!!confirm} title={confirm?.title || ''} message={confirm?.message || ''} confirmLabel={t('confirmDelete')} cancelLabel={t('cancel')}
        onCancel={() => setConfirm(null)} onConfirm={() => { const a = confirm.action; setConfirm(null); a(); }} />
    </main>
  );
}

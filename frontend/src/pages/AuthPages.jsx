import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errMsg } from '../api.js';
import { useApp } from '../context/AppContext.jsx';
import { PageTitle, ErrorBox, Field, Select, PasswordField } from '../components/ui.jsx';

export function Landing() {
  const { t, user } = useApp();
  const features = [
    ['🌾 Farm & Crop Records', 'Farm, field aur crop cycle ka pura record ek jagah.'],
    ['🧪 Soil Intelligence', 'pH, moisture, NPK manual entry with units aur salah.'],
    ['🌦️ Live Weather', 'Open-Meteo live weather farm location par. Fake weather kabhi nahi.'],
    ['🤖 AI Crop Analysis', 'Photo se AI jाँच, uncertainty ke saath. Demo mode clearly labelled.'],
    ['🚜 Harvest & Sale', 'Partial sale, oversell rok, gross aur net hisaab automatic.'],
    ['🏛️ Govt Schemes', 'Official link ke saath yojana jankari. Eligibility guarantee nahi.'],
  ];
  return (
    <main>
      <section className="card" style={{ background: 'linear-gradient(135deg,#1c3d10,#3d7f21)', color: '#fff', padding: '2rem 1.25rem' }}>
        <h1 className="text-3xl font-extrabold">🌱 AgroSetu AI</h1>
        <p className="mt-2 text-lg">{t('welcome')}</p>
        <p className="mt-1 opacity-90">{t('tagline')}</p>
        <div className="flex flex-wrap gap-3 mt-5">
          {user ? <Link className="btn" style={{ background: '#f2b705', color: '#1c3d10' }} to="/dashboard">{t('dashboard')}</Link>
            : <><Link className="btn" style={{ background: '#f2b705', color: '#1c3d10' }} to="/login">{t('login')}</Link><Link className="btn btn-secondary" to="/register">{t('register')}</Link></>}
        </div>
        <p className="mt-4 text-sm opacity-90">Demo login: farmer@agrosetu.in / farmer123</p>
      </section>
      <section className="grid-cards mt-4" aria-label="Features">
        {features.map(([h, p]) => <article key={h} className="card"><h2 className="font-bold text-leaf-900">{h}</h2><p className="text-sm text-gray-600 mt-1">{p}</p></article>)}
      </section>
    </main>
  );
}

export function Login() {
  const { login, t } = useApp(); const nav = useNavigate();
  const [form, setForm] = useState({ email: 'farmer@agrosetu.in', password: 'farmer123' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [googleId, setGoogleId] = useState(null);
  useEffect(() => { api.get('/config').then(r => setGoogleId(r.data.googleClientId)).catch(() => {}); }, []);
  const submit = async (e) => { e.preventDefault(); setBusy(true); setErr('');
    try { const r = await api.post('/auth/login', form); login(r.data.token, r.data.user); nav('/dashboard'); }
    catch (e2) { setErr(errMsg(e2)); } finally { setBusy(false); } };
  return (
    <main className="max-w-md mx-auto">
      <PageTitle>{t('login')} — AgroSetu AI</PageTitle>
      <ErrorBox msg={err} />
      <form className="card grid gap-3 mt-3" onSubmit={submit}>
        <Field id="login-email" label="Email" type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
        <PasswordField id="login-password" label="Password" required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
        <button className="btn" type="submit" disabled={busy}>{busy ? t('loading') : t('login')}</button>
        <button className="btn btn-secondary" type="button" disabled={!googleId} title={googleId ? '' : 'Set GOOGLE_CLIENT_ID in backend .env'}
          onClick={() => setErr('Google sign-in: use Google Identity Services button integration with your GOOGLE_CLIENT_ID; backend endpoint POST /api/auth/google verifies the token server-side.')}>
          Continue with Google{googleId ? '' : ' (not configured)'}
        </button>
        <p className="text-sm"><Link to="/forgot-password">Forgot password?</Link> · <Link to="/register">{t('register')}</Link></p>
      </form>
    </main>
  );
}

export function Register() {
  const { login, t } = useApp(); const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', role: 'farmer' }); const { lang } = useApp();
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (e) => { e.preventDefault(); setErr('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { setErr(lang === 'hi' ? 'Sahi email likhein' : 'Enter a valid email'); return; }
    if (form.password.length < 6 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) { setErr(lang === 'hi' ? 'Password kam se kam 6 character, akshar + number dono hon' : 'Password: at least 6 characters with letters and numbers'); return; }
    if (form.password !== form.confirmPassword) { setErr(lang === 'hi' ? 'Dono password ek jaise nahi hain' : 'Passwords do not match'); return; }
    setBusy(true);
    try { const r = await api.post('/auth/register', form); login(r.data.token, r.data.user); nav('/profile'); }
    catch (e2) { setErr(errMsg(e2)); } finally { setBusy(false); } };
  return (
    <main className="max-w-md mx-auto">
      <PageTitle>{t('register')} — AgroSetu AI</PageTitle>
      <ErrorBox msg={err} />
      <form className="card grid gap-3 mt-3" onSubmit={submit}>
        <Field id="reg-name" label="Full name / पूरा नाम" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
        <Field id="reg-email" label="Email" type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
        <PasswordField id="reg-password" label="Password (min 6, letters + numbers)" required minLength={6} showStrength value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
        <PasswordField id="reg-confirm-password" label="Confirm password / Password fir likhein" required value={form.confirmPassword} onChange={e => setForm({ ...form, confirmPassword: e.target.value })} />
        {form.confirmPassword && form.password !== form.confirmPassword && <p className="text-sm" style={{ color: '#b3261e' }} role="alert">Passwords do not match / Dono password ek jaise nahi hain</p>}
        <Select id="reg-role" label="Role" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
          <option value="farmer">Farmer / किसान</option><option value="expert">Agricultural Expert</option>
        </Select>
        <button className="btn" type="submit" disabled={busy}>{busy ? t('loading') : t('register')}</button>
        <p className="text-sm">Already have account? <Link to="/login">{t('login')}</Link></p>
      </form>
    </main>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState(''); const [msg, setMsg] = useState(''); const [token, setToken] = useState('');
  const [password, setPassword] = useState(''); const [confirmPassword, setConfirmPassword] = useState(''); const [err, setErr] = useState(''); const { lang } = useApp();
  const request = async (e) => { e.preventDefault(); setErr('');
    try { const r = await api.post('/auth/forgot-password', { email }); setMsg(r.data.message + (r.data.note ? ' ' + r.data.note : '')); if (r.data.demoResetToken) setToken(r.data.demoResetToken); }
    catch (e2) { setErr(errMsg(e2)); } };
  const reset = async (e) => { e.preventDefault(); setErr('');
    if (password !== confirmPassword) { setErr(lang === 'hi' ? 'Dono password ek jaise nahi hain' : 'Passwords do not match'); return; }
    try { const r = await api.post('/auth/reset-password', { email, token, password, confirmPassword }); setMsg(r.data.message); }
    catch (e2) { setErr(errMsg(e2)); } };
  return (
    <main className="max-w-md mx-auto">
      <PageTitle>Forgot Password</PageTitle>
      <ErrorBox msg={err} />{msg && <p className="card mt-2" role="status">{msg}</p>}
      <form className="card grid gap-3 mt-3" onSubmit={request}>
        <Field id="forgot-email" label="Email" type="email" required value={email} onChange={e => setEmail(e.target.value)} />
        <button className="btn" type="submit">Request reset token</button>
      </form>
      <form className="card grid gap-3 mt-3" onSubmit={reset}>
        <Field id="reset-token" label="Reset token (demo preview me yahi aayega)" required value={token} onChange={e => setToken(e.target.value)} />
        <PasswordField id="reset-password" label="New password" required minLength={6} showStrength value={password} onChange={e => setPassword(e.target.value)} />
        <PasswordField id="reset-confirm-password" label="Confirm new password" required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
        <button className="btn" type="submit">Set new password</button>
      </form>
    </main>
  );
}

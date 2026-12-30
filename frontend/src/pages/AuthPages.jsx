import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errMsg, checkBackend, OLD_BACKEND_MSG } from '../api.js';
import { useApp } from '../context/AppContext.jsx';
import { PageTitle, ErrorBox, Field, PasswordField } from '../components/ui.jsx';
import { googleClientId, loadGoogleIdentityScript } from '../googleAuth.js';

// Continue with Google button.
// Client ID set hai to asli Google button dikhta hai aur Google ka credential
// backend ko jata hai. Client ID nahi hai to button band rehta hai aur simple
// note dikhta hai — click par error/crash nahi hota.
export function GoogleContinue({ onError }) {
  const { login, lang } = useApp(); const nav = useNavigate();
  const boxRef = useRef(null); const boxId = useId().replace(/:/g, '');
  const [loadFailed, setLoadFailed] = useState(false); const [attempt, setAttempt] = useState(0);
  const clientId = googleClientId();
  useEffect(() => {
    if (!clientId || !boxRef.current) return undefined;
    let cancelled = false;
    loadGoogleIdentityScript()
      .then((google) => {
        if (cancelled || !boxRef.current) return;
        google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            try {
              const r = await api.post('/auth/google', { idToken: response.credential, credential: response.credential });
              login(r.data.token, r.data.user); nav('/dashboard');
            } catch (e) { onError?.(errMsg(e)); }
          },
        });
        boxRef.current.innerHTML = '';
        google.accounts.id.renderButton(boxRef.current, {
          type: 'standard', theme: 'outline', size: 'large', text: 'continue_with',
          shape: 'rectangular', logo_alignment: 'left', width: 320, locale: lang === 'hi' ? 'hi' : 'en',
        });
      })
      .catch(() => { if (!cancelled) setLoadFailed(true); });
    return () => { cancelled = true; };
  }, [clientId, attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!clientId) {
    return (<>
      <button className="btn btn-secondary" type="button" disabled aria-disabled="true">Continue with Google</button>
      <p className="note-text">{lang === 'hi' ? 'Google login jald aayega. Abhi email aur password se login karein.' : 'Google login coming soon. Please login with email and password.'}</p>
    </>);
  }
  if (loadFailed) {
    return (<>
      <button className="btn btn-secondary" type="button" onClick={() => { setLoadFailed(false); setAttempt(a => a + 1); }}>Continue with Google</button>
      <p className="note-text">{lang === 'hi' ? 'Google login abhi load nahi hua. Dobara try karein ya email aur password se login karein.' : 'Google login could not load. Try again or login with email and password.'}</p>
    </>);
  }
  return <div id={`google-continue-${boxId}`} ref={boxRef} style={{ display: 'flex', justifyContent: 'center', minHeight: 44 }} aria-label="Continue with Google" />;
}


export function BackendCheck() {
  const [unreachable, setUnreachable] = useState(false);
  useEffect(() => {
    let live = true;
    const check = () => checkBackend().then(r => { if (live) setUnreachable(!r.ok); });
    check();
    // Backend baad me chalu ho jaye to warning apne aap hat jayegi.
    const timer = setInterval(check, 5000);
    return () => { live = false; clearInterval(timer); };
  }, []);
  if (!unreachable) return null;
  return <p className="card mt-3" role="alert" style={{ background: '#fff8e1', border: '1px solid #f2b705' }}>⚠️ {OLD_BACKEND_MSG}</p>;
}

export function Landing() {
  const { t, user } = useApp();
  const features = [
    ['🌾 Farm & Crop Records', 'Farm, field aur crop cycle ka pura record ek jagah.'],
    ['🧪 Soil Intelligence', 'pH, moisture, NPK manual entry with units aur salah.'],
    ['🌦️ Live Weather', 'Farm ki jagah ka asli mausam. Jhootha mausam kabhi nahi.'],
    ['🤖 AI Crop Analysis', 'Photo se AI jaanch. Demo mode saaf likha aayega.'],
    ['🚜 Harvest & Sale', 'Partial sale, oversell rok, gross aur net hisaab automatic.'],
    ['🏛️ Govt Schemes', 'Official link ke saath yojana jankari. Eligibility guarantee nahi.'],
    ['⚖️ Wazan Hisaab', 'Bori-bori wazan se total kg, quintal aur paisa, slip print ke saath.'],
    ['📅 Fasal Calendar', 'Buwai se katai tak din, stage aur katai countdown.'],
    ['🗺️ Rajya-Jila', 'Saare rajya aur jile dropdown se chunein.'],
  ];
  return (
    <main>
      <section className="card landing-hero hero-banner">
        <img className="hero-img" src="/hero-farm.svg" alt="Hara bhara khet, tractor, gehu ki fasal aur phone par AgroSetu AI app" />
        <div className="hero-overlay">
          <h1 className="text-4xl font-extrabold">🌱 AgroSetu AI</h1>
          <p className="mt-2 text-xl font-bold">{t('welcome')}</p>
          <p className="mt-1">{t('tagline')}</p>
          <p className="hero-flow">🌾 Khet → 🌱 Fasal → 🌦️ Mausam → 🤖 AI Jaanch → ⚖️ Wazan → 💰 Mandi → 📄 Report PDF</p>
          <div className="flex flex-wrap gap-3 mt-4">
            {user ? <Link className="btn" style={{ background: '#f2b705', color: '#1c3d10' }} to="/dashboard">{t('dashboard')}</Link>
              : <><Link className="btn" style={{ background: '#f2b705', color: '#1c3d10' }} to="/login">{t('login')}</Link><Link className="btn btn-secondary" to="/register">{t('register')}</Link></>}
          </div>
          <p className="mt-3 text-sm">Demo login: farmer@agrosetu.in / farmer123</p>
        </div>
      </section>
      <section className="hero-chips" aria-label="Is app me kya kya hota hai">
        {['🌦️ Asli Mausam (LIVE)', '🤖 Photo se AI Jaanch', '💬 AI se kuch bhi poochhein', '⚖️ Wazan Hisaab', '💰 Jila Mandi Bhav', '🏛️ Sarkari Yojana', '📄 Ek Page Report PDF', '💾 Mera Data Save'].map((c) => <span key={c} className="hero-chip">{c}</span>)}
      </section>
      <section className="grid-cards mt-4" aria-label="Features">
        {features.map(([h, p]) => <article key={h} className="card landing-feature"><h2 className="font-bold text-leaf-900">{h}</h2><p className="text-sm text-gray-600 mt-1">{p}</p></article>)}
      </section>
    </main>
  );
}

export function Login() {
  const { login, t } = useApp(); const nav = useNavigate();
  const [form, setForm] = useState({ email: 'farmer@agrosetu.in', password: 'farmer123' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (e) => { e.preventDefault(); setBusy(true); setErr('');
    try { const r = await api.post('/auth/login', { email: form.email.trim(), password: form.password.trim() }); login(r.data.token, r.data.user); nav('/dashboard'); }
    catch (e2) { setErr(errMsg(e2)); } finally { setBusy(false); } };
  return (
    <main className="max-w-md mx-auto">
      <PageTitle>{t('login')} — AgroSetu AI</PageTitle>
      <BackendCheck />
      <ErrorBox msg={err} />
      <form className="card grid gap-3 mt-3" onSubmit={submit}>
        <Field id="login-email" label="Email" type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
        <PasswordField id="login-password" label="Password" required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
        <button className="btn" type="submit" disabled={busy}>{busy ? t('loading') : t('login')}</button>
        <GoogleContinue onError={setErr} />
        <p className="text-sm"><Link to="/forgot-password">Forgot password?</Link> · <Link to="/register">{t('register')}</Link></p>
      </form>
    </main>
  );
}

export function Register() {
  const { login, t } = useApp(); const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' }); const { lang } = useApp();
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (e) => { e.preventDefault(); setErr('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) { setErr(lang === 'hi' ? 'Sahi email likhein' : 'Enter a valid email'); return; }
    if (form.password.length < 6 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) { setErr(lang === 'hi' ? 'Password kam se kam 6 character, akshar + number dono hon' : 'Password: at least 6 characters with letters and numbers'); return; }
    if (form.password !== form.confirmPassword) { setErr(lang === 'hi' ? 'Dono password ek jaise nahi hain' : 'Passwords do not match'); return; }
    setBusy(true);
    try { const r = await api.post('/auth/register', { ...form, name: form.name.trim(), email: form.email.trim(), password: form.password.trim(), confirmPassword: form.confirmPassword.trim() }); login(r.data.token, r.data.user); nav('/profile'); }
    catch (e2) { setErr(errMsg(e2)); } finally { setBusy(false); } };
  return (
    <main className="max-w-md mx-auto">
      <PageTitle>{t('register')} — AgroSetu AI</PageTitle>
      <BackendCheck />
      <p className="note-text">{lang === 'hi' ? 'Pehle sirf naam, email aur password. Gaon, rajya, jila aur mobile baad me profile me bhar sakte hain.' : 'Only name, email and password first. Village, state, district and mobile can be filled later in your profile.'}</p>
      <ErrorBox msg={err} />
      <form className="card grid gap-3 mt-3" onSubmit={submit}>
        <Field id="reg-name" label="Full name / पूरा नाम" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
        <Field id="reg-email" label="Email" type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
        <PasswordField id="reg-password" label="Password (min 6, letters + numbers)" required minLength={6} showStrength value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
        <PasswordField id="reg-confirm-password" label="Confirm password / Password fir likhein" required value={form.confirmPassword} onChange={e => setForm({ ...form, confirmPassword: e.target.value })} />
        {form.confirmPassword && form.password !== form.confirmPassword && <p className="text-sm" style={{ color: '#b3261e' }} role="alert">Passwords do not match / Dono password ek jaise nahi hain</p>}
        <button className="btn" type="submit" disabled={busy}>{busy ? t('loading') : t('register')}</button>
        <GoogleContinue onError={setErr} />
        <p className="text-sm">Pehle se account hai? / Already have account? <Link to="/login">{t('login')}</Link></p>
      </form>
    </main>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState(''); const [msg, setMsg] = useState(''); const [token, setToken] = useState('');
  const [password, setPassword] = useState(''); const [confirmPassword, setConfirmPassword] = useState(''); const [err, setErr] = useState(''); const { lang, t } = useApp();
  const [busy, setBusy] = useState(false); const [done, setDone] = useState(false);
  const request = async (e) => { e.preventDefault(); setErr(''); setMsg(''); setDone(false); setBusy(true);
    try { const r = await api.post('/auth/forgot-password', { email: email.trim() }); setMsg(r.data.message + (r.data.note ? ' ' + r.data.note : '')); if (r.data.demoResetToken) setToken(r.data.demoResetToken); }
    catch (e2) { setErr(errMsg(e2)); } finally { setBusy(false); } };
  const reset = async (e) => { e.preventDefault(); setErr(''); setMsg('');
    if (password.length < 6 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) { setErr(lang === 'hi' ? 'Naya password kam se kam 6 character, akshar + number dono hon' : 'New password: at least 6 characters with letters and numbers'); return; }
    if (password !== confirmPassword) { setErr(lang === 'hi' ? 'Dono password ek jaise nahi hain' : 'Passwords do not match'); return; }
    setBusy(true);
    try { const r = await api.post('/auth/reset-password', { email: email.trim(), token: token.trim(), password: password.trim(), confirmPassword: confirmPassword.trim() }); setMsg(r.data.message); setDone(true); setToken(''); setPassword(''); setConfirmPassword(''); }
    catch (e2) { setErr(errMsg(e2)); } finally { setBusy(false); } };
  return (
    <main className="max-w-md mx-auto">
      <PageTitle>Password bhool gaye / Forgot Password</PageTitle>
      <BackendCheck />
      <p className="note-text">{lang === 'hi' ? 'DEMO: asli email nahi jayega. Email dal kar code mangein, code yahi page par dikhega, fir neeche naya password set karein.' : 'DEMO: no real email is sent. Request a code with your email, it will show on this page, then set a new password below.'}</p>
      <ErrorBox msg={err} />{msg && <p className="card success-box mt-2" role="status">✅ {msg}{done && <> <Link to="/login">{t('login')}</Link></>}</p>}
      <form className="card grid gap-3 mt-3" onSubmit={request}>
        <Field id="forgot-email" label="Email" type="email" required value={email} onChange={e => setEmail(e.target.value)} />
        <button className="btn" type="submit" disabled={busy}>{busy ? t('loading') : 'Password reset code bhejein / Send reset code'}</button>
      </form>
      <form className="card grid gap-3 mt-3" onSubmit={reset}>
        <Field id="reset-token" label="Reset code (upar wale message me aayega)" required value={token} onChange={e => setToken(e.target.value)} />
        <PasswordField id="reset-password" label="Naya password / New password" required minLength={6} showStrength value={password} onChange={e => setPassword(e.target.value)} />
        <PasswordField id="reset-confirm-password" label="Naya password fir likhein / Confirm new password" required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
        <button className="btn" type="submit" disabled={busy}>{busy ? t('loading') : 'Set new password / Naya password set karein'}</button>
      </form>
      <p className="text-sm mt-3"><Link to="/login">← {t('login')}</Link></p>
    </main>
  );
}

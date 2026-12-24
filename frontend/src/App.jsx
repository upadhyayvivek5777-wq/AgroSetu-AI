import { Routes, Route, NavLink, Navigate, Link, useNavigate, useLocation } from 'react-router-dom';
import { useApp } from './context/AppContext.jsx';
import { Landing, Login, Register, ForgotPassword } from './pages/AuthPages.jsx';
import { Dashboard, Farms, Crops } from './pages/FarmPages.jsx';
import { SoilWeather, AiPage } from './pages/AiPages.jsx';
import { Activities, HarvestSale, Finance } from './pages/FinancePages.jsx';
import { MandiMarket, Schemes, Notifications, Profile, History, Admin } from './pages/OtherPages.jsx';
import { Report } from './pages/ReportPage.jsx';
import { WazanHisaab, FasalCalendar, SprayAdvice } from './pages/ToolsPages.jsx';
import { DemoMode } from './pages/DemoPage.jsx';
import { Avatar, FlowNext } from './components/ui.jsx';
import api from './api.js';

function Protected({ children }) { const { user } = useApp(); return user ? children : <Navigate to="/login" replace />; }

export default function App() {
  const { user, logout, lang, setLang, t } = useApp(); const nav = useNavigate(); const location = useLocation();
  const doLogout = async () => { try { await api.post('/auth/logout'); } catch {} logout(); nav('/'); };
  // Menu kisan ke asli flow se, step by step: pehle khet, fir fasal, mitti-mausam,
  // spray, photo jaanch, kaam, katai, hisaab, wazan, mandi, calendar, yojana, report, suchna.
  const links = user ? [
    ['/dashboard', t('dashboard')], ['/demo', lang === 'hi' ? '▶️ Demo Chalao' : '▶️ Run Demo'],
    ['/farms', t('farms'), 1], ['/crops', t('crops'), 2], ['/soil-weather', t('soilWeather'), 3],
    ['/spray', t('spray'), 4], ['/ai', t('ai'), 5], ['/activities', t('activities'), 6],
    ['/harvest-sale', t('harvest'), 7], ['/finance', t('finance'), 8], ['/wazan', t('wazan'), 9],
    ['/mandi-market', t('mandi'), 10], ['/calendar', t('calendar'), 11], ['/schemes', t('schemes'), 12],
    ['/report', t('report'), 13], ['/notifications', t('notifications'), 14], ['/profile', t('profile')],
    ...(user.role === 'admin' ? [['/admin', t('admin')]] : []),
  ] : [['/schemes', t('schemes')], ['/login', t('login')], ['/register', t('register')]];
  return (
    <div className="min-h-screen flex flex-col">
      <header style={{ background: '#1c3d10' }} className="text-white sticky top-0 z-10 shadow">
        <div className="max-w-6xl mx-auto px-3 py-2 flex items-center gap-3 flex-wrap">
          <Link to="/" className="font-extrabold text-lg text-white" style={{ textDecoration: 'none' }}>🌱 AgroSetu AI</Link>
          <div className="ml-auto flex items-center gap-2">
            <label htmlFor="lang-toggle" className="text-sm">भाषा/Language</label>
            <select id="lang-toggle" aria-label="भाषा चुनें / Choose language" className="input lang-select" value={lang === 'en' ? 'en' : 'hi'} onChange={e => setLang(e.target.value)}>
              <option value="hi">हिंदी / Hindi</option><option value="en">English</option>
            </select>
            {user && <><Avatar name={user.name} size={34} /><span className="text-sm hidden sm:inline">{user.name} ({user.role})</span>
              <button className="btn" style={{ background: '#f2b705', color: '#1c3d10', minHeight: 38 }} type="button" onClick={doLogout}>{t('logout')}</button></>}
          </div>
        </div>
        <nav aria-label="Main navigation" className="max-w-6xl mx-auto px-3 pb-2 flex gap-1 overflow-x-auto">
          {links.map(([to, label, step]) => <NavLink key={to} to={to} className={({ isActive }) => 'navlink' + (isActive ? ' active' : '')}>{step ? `${step}. ${label}` : label}</NavLink>)}
        </nav>
      </header>
      <div className="max-w-6xl mx-auto w-full px-3 py-4 flex-1">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/schemes" element={<Schemes />} />
          <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
          <Route path="/demo" element={<Protected><DemoMode /></Protected>} />
          <Route path="/farms" element={<Protected><Farms /></Protected>} />
          <Route path="/crops" element={<Protected><Crops /></Protected>} />
          <Route path="/soil-weather" element={<Protected><SoilWeather /></Protected>} />
          <Route path="/ai" element={<Protected><AiPage /></Protected>} />
          <Route path="/activities" element={<Protected><Activities /></Protected>} />
          <Route path="/harvest-sale" element={<Protected><HarvestSale /></Protected>} />
          <Route path="/finance" element={<Protected><Finance /></Protected>} />
          <Route path="/mandi-market" element={<Protected><MandiMarket /></Protected>} />
          <Route path="/report" element={<Protected><Report /></Protected>} />
          <Route path="/wazan" element={<Protected><WazanHisaab /></Protected>} />
          <Route path="/calendar" element={<Protected><FasalCalendar /></Protected>} />
          <Route path="/spray" element={<Protected><SprayAdvice /></Protected>} />
          <Route path="/notifications" element={<Protected><Notifications /></Protected>} />
          <Route path="/profile" element={<Protected><Profile /></Protected>} />
          <Route path="/history/:cropId" element={<Protected><History /></Protected>} />
          <Route path="/admin" element={<Protected><Admin /></Protected>} />
          <Route path="*" element={<main className="card"><h1 className="text-xl font-bold">Ye page nahi mila / Page not found</h1><p className="mt-2"><Link to="/">AgroSetu AI home par jayein / Go home</Link></p></main>} />
        </Routes>
        {user && <FlowNext pathname={location.pathname} />}
      </div>
      <footer style={{ background: '#1c3d10' }} className="text-white text-sm">
        <div className="max-w-6xl mx-auto px-3 py-3">AgroSetu AI — Kisan ke liye smart salah · AI salah par expert se confirm karein · Demo data par Demo saaf likha hai</div>
      </footer>
    </div>
  );
}

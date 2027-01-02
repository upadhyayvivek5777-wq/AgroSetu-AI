import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { googleClientId, DEFAULT_GOOGLE_CLIENT_ID } from '../googleAuth.js';
import { INDIA_LOCATIONS, STATE_NAMES, districtsOf, normalizeState, searchDistricts, findDistrict, isValidDistrict } from '../indiaLocations.js';
import { calcWazan } from '../pages/ToolsPages.jsx';
const src = path.resolve(process.cwd(), 'src');
function allFiles(dir){ return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=> e.isDirectory()? allFiles(path.join(dir,e.name)) : [path.join(dir,e.name)]).filter(f=>/\.(jsx|js)$/.test(f) && !f.includes('__tests__')); }
describe('AgroSetu AI frontend audit', () => {
  it('no duplicate static element ids in JSX', () => {
    const ids = [];
    for (const f of allFiles(src)) { const txt = fs.readFileSync(f,'utf8'); for (const m of txt.matchAll(/\bid="([^"]+)"/g)) ids.push(m[1]); }
    const dup = ids.filter((x,i)=>ids.indexOf(x)!==i);
    expect(dup).toEqual([]);
    expect(ids.length).toBeGreaterThan(20);
  });
  it('all nav routes exist in App routes', () => {
    const app = fs.readFileSync(path.join(src,'App.jsx'),'utf8');
    for (const r of ['/dashboard','/farms','/crops','/beej','/paudha','/naap','/soil-weather','/ai','/activities','/harvest-sale','/upaj','/finance','/mandi-market','/schemes','/notifications','/profile','/admin','/login','/register','/forgot-password'])
      expect(app).toContain(`path="${r}"`);
  });
  it('Hindi and English dictionaries have same keys', () => {
    const ctx = fs.readFileSync(path.join(src,'context/AppContext.jsx'),'utf8');
    const en = ctx.match(/en: \{([^}]+)\}/)[1]; const hi = ctx.match(/hi: \{([^}]+)\}/)[1];
    const keys = s => [...s.matchAll(/(\w+):/g)].map(m=>m[1]).sort();
    expect(keys(hi)).toEqual(keys(en));
  });
  it('every button has type or is inside submit form context (no bare buttons without handler/type)', () => {
    for (const f of allFiles(src)) { const txt = fs.readFileSync(f,'utf8');
      for (const m of txt.matchAll(/<button(?![^>]*\btype=)[^>]*>/g)) throw new Error(`Button without type in ${f}: ${m[0]}`);
    }
  });
});
describe('AgroSetu AI upgrade audit', () => {
  const read = (rel) => fs.readFileSync(path.join(src, rel), 'utf8');
  it('camera capture UI present with permission flow, retake, upload', () => {
    const ai = read('pages/AiPages.jsx');
    for (const k of ['getUserMedia', 'capturePhoto', 'startCamera', 'stopCamera', 'photoTake', 'photoUpload', 'diseaseCheck', 'nutrientKami', 'Retake', 'capture="environment"'])
      expect(ai).toContain(k);
  });
  it('report route + print CSS + PDF/Print only, CSV button nahi', () => {
    expect(read('App.jsx')).toContain('path="/report"');
    const rep = read('pages/ReportPage.jsx');
    for (const k of ['window.print', 'print-area', '/reports/finance', '/reports/crop/', 'printOnly', 'report-table', 'report-footer', 'Agriculture:', 'Download PDF (A4)', 'downloadPdf', "'pdf'", 'agrosetu-finance-report.pdf']) expect(rep).toContain(k);
    for (const k of ['downloadCsv', 'Download CSV', 'CSV download', '.csv', "'csv'", 'Kisan / Farmer']) expect(rep).not.toContain(k);
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    for (const k of ['@media print', '@page', 'size:A4 portrait', 'printing-finance', 'print-color-adjust:exact', 'minmax(0,1fr)']) expect(css).toContain(k);
  });
  it('password strength, show/hide, confirm password present', () => {
    expect(read('components/ui.jsx')).toContain('PasswordField');
    const auth = read('pages/AuthPages.jsx');
    for (const k of ['reg-confirm-password', 'reset-confirm-password', 'showStrength', 'do not match']) expect(auth).toContain(k);
  });
  it('delete options present everywhere', () => {
    const all = allFiles(src).map(f => fs.readFileSync(f, 'utf8')).join('\n');
    for (const k of ['/soil/', '/expenses/', '/harvests/', '/sales/', '/marketplace/', '/notifications', '/ai/diagnoses/', '/ai/chat/history', '/ai/chat/messages/', '/auth/account', '/my-data', 'ConfirmDialog'])
      expect(all).toContain(k);
  });
  it('search/filter/sort + dashboard chart present', () => {
    const all = allFiles(src).map(f => fs.readFileSync(f, 'utf8')).join('\n');
    for (const k of ['crop-search', 'mandi-sort', 'market-search', 'BarChart', 'weather-day'])
      expect(all).toContain(k);
  });
});

describe('Continue with Google + Forgot password', () => {
  it('google client id helper: public default bina .env, env override trimmed', () => {
    expect(DEFAULT_GOOGLE_CLIENT_ID.endsWith('.apps.googleusercontent.com')).toBe(true);
    expect(googleClientId({})).toBe(DEFAULT_GOOGLE_CLIENT_ID);
    expect(googleClientId({ VITE_GOOGLE_CLIENT_ID: '  abc.apps.googleusercontent.com ' })).toBe('abc.apps.googleusercontent.com');
    expect(googleClientId({ VITE_GOOGLE_CLIENT_ID: '   ' })).toBe(DEFAULT_GOOGLE_CLIENT_ID);
  });
  it('google button: real button when configured, simple disabled note when not', () => {
    const auth = fs.readFileSync(path.join(src, 'pages/AuthPages.jsx'), 'utf8');
    const helper = fs.readFileSync(path.join(src, 'googleAuth.js'), 'utf8');
    for (const k of ['GoogleContinue', 'renderButton', "text: 'continue_with'", "api.post('/auth/google'", 'response.credential', 'Continue with Google', 'disabled aria-disabled="true"', 'Google login jald aayega', 'Google login abhi load nahi hua'])
      expect(auth).toContain(k);
    expect(helper).toContain('https://accounts.google.com/gsi/client');
    expect(helper).toContain('VITE_GOOGLE_CLIENT_ID');
    // Login and Register dono par button hai
    expect(auth.match(/<GoogleContinue/g)).toHaveLength(2);
  });
  it('forgot password UI: request, demo code autofill, reset, login link, simple Hindi', () => {
    const auth = fs.readFileSync(path.join(src, 'pages/AuthPages.jsx'), 'utf8');
    for (const k of ['forgot-email', 'reset-token', 'reset-password', 'reset-confirm-password',
      "api.post('/auth/forgot-password'", "api.post('/auth/reset-password'", 'demoResetToken', 'setToken(r.data.demoResetToken)',
      'Password reset code bhejein', 'Set new password / Naya password set karein', 'to="/login"', 'DEMO: asli email nahi jayega'])
      expect(auth).toContain(k);
  });
});

describe('simple user language audit', () => {
  it('no technical developer text or pink error box in UI', () => {
    const all = allFiles(src).map(f => fs.readFileSync(f, 'utf8')).join('\n');
    // Env-var names in code (VITE_GOOGLE_CLIENT_ID) are configuration, not
    // text shown to the user; displayed technical text must never appear.
    for (const k of ['GEMINI_API_KEY', 'POST /api', 'server-side', 'not configured', '#fde8e8'])
      expect(all).not.toContain(k);
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    expect(css).not.toContain('#fde8e8');
    expect(css).toContain('.error-box');
    const auth = fs.readFileSync(path.join(src, 'pages/AuthPages.jsx'), 'utf8');
    expect(auth).toContain('Google login jald aayega');
    expect(auth).toContain('Google login coming soon');
  });
});

describe('Wazan Hisaab + Fasal Calendar + Rajya-Jila', () => {
  it('wazan calc: 15 bori example 1112.6 kg, 27815 rupaye', () => {
    const r = calcWazan('75\n74.6\n71.5\n76\n72.5\n73\n74\n75\n75\n75.5\n71.5\n76\n75\n75.5\n72.5', '2500');
    expect(r.bagCount).toBe(15); expect(r.totalKg).toBe(1112.6);
    expect(r.quintalPart).toBe(11); expect(r.kgPart).toBe(12.6); expect(r.totalMoney).toBe(27815);
    expect(calcWazan('abc', '2500')).toBeNull();
  });
  it('state-district mapping: 36 rajya, UP 75 jile, Prayagraj/Bhadohi, Karnataka alag', () => {
    expect(STATE_NAMES).toHaveLength(36);
    expect(Object.values(INDIA_LOCATIONS).reduce((n, d) => n + d.length, 0)).toBeGreaterThan(750);
    expect(districtsOf('Uttar Pradesh')).toHaveLength(75);
    expect(isValidDistrict('Uttar Pradesh', 'Prayagraj')).toBe(true);
    expect(isValidDistrict('Uttar Pradesh', 'Bhadohi')).toBe(true);
    expect(isValidDistrict('Karnataka', 'Bengaluru Urban')).toBe(true);
    expect(isValidDistrict('Karnataka', 'Prayagraj')).toBe(false);
  });
  it('purana naam search: Allahabad se Prayagraj, Faizabad se Ayodhya', () => {
    expect(searchDistricts('Uttar Pradesh', 'Allahabad')).toContain('Prayagraj');
    expect(searchDistricts('Uttar Pradesh', 'Faizabad')).toContain('Ayodhya');
    expect(findDistrict('Allahabad')).toContainEqual({ state: 'Uttar Pradesh', district: 'Prayagraj' });
    expect(searchDistricts('Karnataka', 'Allahabad')).toEqual([]);
  });
  it('naye page, route, nav aur dashboard shortcut present', () => {
    const app = fs.readFileSync(path.join(src, 'App.jsx'), 'utf8');
    for (const r of ['/wazan', '/calendar']) expect(app).toContain(`path="${r}"`);
    const tools = fs.readFileSync(path.join(src, 'pages/ToolsPages.jsx'), 'utf8');
    for (const k of ['WazanHisaab', 'FasalCalendar', 'StateDistrictSelect', 'wazan-weights', 'Example bharo', 'Slip Print', '/crop-calendar', 'progressPercent', 'Rajya chunein'])
      expect(tools).toContain(k);
    const farm = fs.readFileSync(path.join(src, 'pages/FarmPages.jsx'), 'utf8');
    for (const k of ['Aaj Ka Haal', 'dashboard-actions', "'/wazan'", "'/calendar'", 'dashboard-one-place']) expect(farm).toContain(k);
    const all = allFiles(src).map(f => fs.readFileSync(f, 'utf8')).join('\n');
    for (const k of ['idPrefix="profile"', 'idPrefix="farm"', 'idPrefix="mandi"']) expect(all).toContain(k);
  });
});

describe('chhota register, profile baad me', () => {
  it('register page par sirf naam email password confirm + Google, baaki profile me', () => {
    const auth = fs.readFileSync(path.join(src, 'pages/AuthPages.jsx'), 'utf8');
    const reg = auth.slice(auth.indexOf('export function Register'), auth.indexOf('export function ForgotPassword'));
    for (const k of ['reg-name', 'reg-email', 'reg-password', 'reg-confirm-password', '<GoogleContinue', 'Pehle sirf naam, email aur password'])
      expect(reg).toContain(k);
    for (const k of ['reg-village', 'reg-role', 'StateDistrictSelect', 'idPrefix="reg"'])
      expect(reg).not.toContain(k);
    const other = fs.readFileSync(path.join(src, 'pages/OtherPages.jsx'), 'utf8');
    for (const k of ['Profile baad me pura karein', 'Baad me pura karein — Dashboard par jayein', 'profile-mobile', 'profile-village', 'idPrefix="profile"', 'profile-location'])
      expect(other).toContain(k);
  });
});

describe('backend warning galat nahi aayegi, retry check', () => {
  it('backend chal raha ho to warning nahi, 3 baar retry ke baad hi warning', async () => {
    const apiSrc = fs.readFileSync(path.join(src, 'api.js'), 'utf8');
    for (const k of ['REQUIRED_API_VERSION = 14', 'Backend band hai', 'attempts = 3', 'AgroSetu AI backend OK chal raha hai', 'checkBackend', "api.get('/health'"])
      expect(apiSrc).toContain(k);
    expect(apiSrc).not.toContain('e?.message');
    expect(apiSrc).not.toContain('Backend purana ya band hai');
    expect(apiSrc).not.toContain('< REQUIRED_API_VERSION');
    const auth = fs.readFileSync(path.join(src, 'pages/AuthPages.jsx'), 'utf8');
    expect(auth).toContain('BackendCheck');
    expect((auth.match(/<BackendCheck \/>/g) || []).length).toBe(3);
  });
});

describe('404 par page ka naam, generic message nahi', () => {
  it('errMsg action name ke saath, console log failed route, purana token saaf', () => {
    const apiSrc = fs.readFileSync(path.join(src, 'api.js'), 'utf8');
    for (const k of ['actionName', 'Google login', 'Dashboard', 'Suchna (notifications)', 'Mausam', 'Mandi',
      'nahi chala. Backend purana hai', 'AgroSetu AI fail:', 'Purana login khatm ho gaya hai',
      "localStorage.removeItem('agrosetu_token')", 'interceptors.response'])
      expect(apiSrc).toContain(k);
    expect(apiSrc).not.toContain('Ye jankari nahi mili. Dobara try karo');
  });
});

describe('sarkari yojana proper, searching e.g. hata diya', () => {
  it('schemes search/category/kaun/kaise/kagaz, app me e.g. nahi', () => {
    const other = fs.readFileSync(path.join(src, 'pages/OtherPages.jsx'), 'utf8');
    for (const k of ['scheme-search', 'scheme-category', 'Yojana ka naam likhein', 'Saari yojana',
      'Kaun aavedan kar sakta hai', 'Kaise aavedan karein', 'Sarkari website kholein',
      'Is naam ki yojana nahi mili', 'guarantee nahi deta'])
      expect(other).toContain(k);
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? (e.name === '__tests__' ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]);
    for (const f of walk(src).filter(x => /\.(jsx?|css)$/.test(x))) {
      const s = fs.readFileSync(f, 'utf8');
      expect(s, f).not.toContain('e.g.');
      expect(s, f).not.toContain('Searching');
    }
  });
});

describe('register flow fix, backend sampark', () => {
  it('proxy 127.0.0.1 par, galat VITE_API_URL par /api apne aap, ek line error, register log', () => {
    const apiSrc = fs.readFileSync(path.join(src, 'api.js'), 'utf8');
    for (const k of ['resolveApiBase', "return '/api'", "v.endsWith('/api')", "return v + '/api'",
      'Register success | POST /auth/register', 'Backend band hai: backend terminal chalao'])
      expect(apiSrc).toContain(k);
    expect(apiSrc).not.toContain('Register ki jankari backend me nahi mili');
    const vite = fs.readFileSync(path.join(src, '..', 'vite.config.js'), 'utf8');
    expect(vite).toContain("'/api': 'http://127.0.0.1:5000'");
    expect(vite).not.toContain('localhost:5000');
  });
});

describe('search district hata diya, sirf dropdown', () => {
  it('UI me Search district, Allahabad, Latitude, Longitude nahi dikhega', () => {
    const pages = ['ToolsPages.jsx','FarmPages.jsx','AuthPages.jsx','OtherPages.jsx','AiPages.jsx']
      .map(f => fs.readFileSync(path.join(src, 'pages', f), 'utf8')).join('\n');
    for (const k of ['Search district', 'Allahabad', 'Type district name', 'district-search', 'Jila khojein', 'label="Latitude', 'label="Longitude'])
      expect(pages).not.toContain(k);
    const tools = fs.readFileSync(path.join(src, 'pages/ToolsPages.jsx'), 'utf8');
    for (const k of ['StateDistrictSelect', '-state', '-district', 'districtsOf(safeState)', 'Jila chunein'])
      expect(tools).toContain(k);
    const farm = fs.readFileSync(path.join(src, 'pages/FarmPages.jsx'), 'utf8');
    for (const k of ['Khet ki location (optional)', 'Meri location lo', 'Village / Gaon'])
      expect(farm).toContain(k);
  });
});

describe('farmer-first dashboard attraction', () => {
  it('bada Hindi swagat, Aaj Ka Haal, mausam card, 4 bade button, duplicate shortcut nahi', () => {
    const farm = fs.readFileSync(path.join(src, 'pages/FarmPages.jsx'), 'utf8');
    const dash = farm.slice(farm.indexOf('export function Dashboard'), farm.indexOf('export function Farms'));
    for (const k of ['farmer-dashboard','dashboard-hero','सुप्रभात','Aaj Ka Haal','dashboard-weather','Aaj ka mausam',
      'Photo Jaanch','Wazan Hisaab','Fasal Calendar','AI se kuch bhi poochhein','dashboard-actions','dashboard-action',
      "api.get('/weather'", 'pareshan hone ki baat nahi'])
      expect(dash).toContain(k);
    for (const route of ['/wazan','/calendar','/spray'])
      expect(dash.split(`'${route}'`).length - 1).toBe(2); // Hindi + English, screen par ek hi button
    expect(dash).not.toContain('Quick shortcuts');
    expect(dash).not.toContain('e.g.');
    const css = fs.readFileSync(path.join(src, 'index.css'), 'utf8');
    for (const k of ['.dashboard-hero','.dashboard-weather','.dashboard-actions','.dashboard-action','min-height:104px','@media (min-width:760px)'])
      expect(css).toContain(k);
  });
});

describe('aaj spray karein ya nahi', () => {
  it('spray page bada faisla, wajah, sahi samay, safety, demo teen din', () => {
    const tools = fs.readFileSync(path.join(src, 'pages/ToolsPages.jsx'), 'utf8');
    for (const k of ['SprayAdvice', 'Aaj Spray Karein ya Nahi?', 'spray-decision', 'spray-yes', 'spray-no',
      "api.get('/spray-advice'", "api.post('/spray-advice/check'", 'Sahi samay', 'Suraksha',
      'sahi-din', 'baarish', 'tez-hawa', 'Demo mausam hai', 'Kyu? Wajah samjhein'])
      expect(tools).toContain(k);
    const app = fs.readFileSync(path.join(src, 'App.jsx'), 'utf8');
    expect(app).toContain('path="/spray"'); const ui2 = fs.readFileSync(path.join(src, 'components/ui.jsx'), 'utf8'); expect(ui2).toContain("'/spray', 'Spray Salah'");
    const farm = fs.readFileSync(path.join(src, 'pages/FarmPages.jsx'), 'utf8');
    expect(farm).toContain('Aaj Spray Karein ya Nahi?');
    expect(farm.split("'/spray'").length - 1).toBe(2);
    const css = fs.readFileSync(path.join(src, 'index.css'), 'utf8');
    for (const k of ['.spray-decision', '.spray-yes', '.spray-no', '.spray-weather-grid', '.spray-demo-buttons'])
      expect(css).toContain(k);
  });
});

describe('temperature proper bada saaf LIVE DEMO sach', () => {
  it('dashboard aur spray par bada tapman, min/max, nami, baarish chance, hawa, LIVE/DEMO badge', () => {
    const farm = fs.readFileSync(path.join(src, 'pages/FarmPages.jsx'), 'utf8');
    for (const k of ['dashboard-temperature','weather-live-badge','🟢 LIVE','Aaj kam se kam','zyada se zyada','Mehsoos hoga','Baarish ka chance','Hawa ki speed','Khet ki location dalo, tabhi yaha asli tapman dikhega','manmani tapman nahi dikhayenge','dashboard-weather-grid'])
      expect(farm).toContain(k);
    const tools = fs.readFileSync(path.join(src, 'pages/ToolsPages.jsx'), 'utf8');
    for (const k of ['spray-temperature','Abhi ka tapman','Aaj kam se kam','Baarish ka chance','Hawa ki speed','needsLocation','Khet ki location dalo, asli tapman dikhega','ye asli tapman nahi hai','DEMO button dabayein'])
      expect(tools).toContain(k);
    const css = fs.readFileSync(path.join(src, 'index.css'), 'utf8');
    for (const k of ['.weather-live-badge','.dashboard-weather-grid','.spray-temperature','font-size:3.6rem'])
      expect(css).toContain(k);
  });
});

describe('demo mode guided selection flow', () => {
  it('dashboard Demo Chalao, 5 step, bolne wali line, Next Back summary, asli data safe', () => {
    const farm = fs.readFileSync(path.join(src, 'pages/FarmPages.jsx'), 'utf8');
    for (const k of ['dashboard-demo-button', 'Demo Chalao', '2 minute me pura project step-by-step dekho', 'Asli data nahi badlega', "to=\"/demo\""])
      expect(farm).toContain(k);
    const demo = fs.readFileSync(path.join(src, 'pages/DemoPage.jsx'), 'utf8');
    for (const k of ['DEMO_STEPS','Dashboard aur Mausam','Photo Jaanch','Aaj Spray Karein ya Nahi?','Wazan Hisaab','Sarkari Yojana',
      '1112.6 kg','₹27,815','Bolne wali line','Agla step','Peeche','Demo pura ho gaya','asli data save, badla ya delete nahi hoga','demo-progress','demo-controls'])
      expect(demo).toContain(k);
    expect(demo).not.toContain('api.post');
    expect(demo).not.toContain('api.delete');
    const app = fs.readFileSync(path.join(src, 'App.jsx'), 'utf8');
    expect(app).toContain('path="/demo"'); expect(app).toContain('Demo Chalao');
    const css = fs.readFileSync(path.join(src, 'index.css'), 'utf8');
    for (const k of ['.dashboard-demo-button','.demo-mode','.demo-step','.demo-big','.demo-speak','.demo-controls'])
      expect(css).toContain(k);
  });
});

describe('full audit Hindi English saaf label', () => {
  it('404 page, select, heading sab Hindi English, technical text nahi', () => {
    const all = allFiles(src).map(f => fs.readFileSync(f, 'utf8')).join('\n');
    for (const k of ['Ye page nahi mila / Page not found','Fasal chunein / Select crop','Khet chunein / Select farm','Plot chunein / Select field','Kaam jodein / Add Activity','Bazaar me cheez jodein','Fasal yaad-dihani banayein','Padha hua karein / Mark as read','Bikri ka hisaab / Sales History','Password bhool gaye / Forgot Password'])
      expect(all).toContain(k);
    for (const bad of ['>Select crop<','>Select farm<','>Select field<','>Page not found<','e.g.','Search district','Type district name'])
      expect(all).not.toContain(bad);
  });
});

describe('profile delete screenshot fix', () => {
  it('district 0 nahi, DELETE galat par Hindi hint, eye button chhota safed', () => {
    expect(normalizeState(' uttar   pradesh ')).toBe('Uttar Pradesh');
    expect(districtsOf('uttar pradesh')).toHaveLength(75);
    expect(normalizeState('galat rajya')).toBe('');
    const other = fs.readFileSync(path.join(src, 'pages/OtherPages.jsx'), 'utf8');
    for (const k of ['Galat likha hai','password nahi, sirf','DELETE','bade aksharo me likhein','delete-hint',"delConfirm.trim() !== 'DELETE'"])
      expect(other).toContain(k);
    const ui = fs.readFileSync(path.join(src, 'components/ui.jsx'), 'utf8');
    expect(ui).toContain('password-row'); expect(ui).toContain('password-eye');
    const css = fs.readFileSync(path.join(src, 'index.css'), 'utf8');
    for (const k of ['.password-eye','flex:0 0 48px','.password-eye:hover','.delete-hint']) expect(css).toContain(k);
  });
});

describe('header language box saaf dikhe', () => {
  it('Hindi/English option, selected value, safed box par kala text', () => {
    const app = fs.readFileSync(path.join(src, 'App.jsx'), 'utf8');
    for (const k of ['id="lang-toggle"', 'className="input lang-select"', "lang === 'en' ? 'en' : 'hi'",
      'onChange={e => setLang(e.target.value)}', '<option value="hi">हिंदी / Hindi</option>',
      '<option value="en">English</option>', 'भाषा चुनें / Choose language'])
      expect(app).toContain(k);
    const css = fs.readFileSync(path.join(src, 'index.css'), 'utf8');
    for (const k of ['.input {', 'background:#fff; color:#1c2b16', '.lang-select {', 'min-width:132px',
      'color:#1c2b16; background:#fff; font-weight:700', '.lang-select option'])
      expect(css).toContain(k);
    const ctx = fs.readFileSync(path.join(src, 'context/AppContext.jsx'), 'utf8');
    for (const k of ["localStorage.getItem('agrosetu_lang') === 'en' ? 'en' : 'hi'",
      "const setLang = (v) => setLangState(v === 'en' ? 'en' : 'hi')"])
      expect(ctx).toContain(k);
  });
});

describe('khet location button saaf dikhe aur kaam kare', () => {
  it('hover par text chhupe nahi, button par Hindi text, error Hindi me', () => {
    const farm = fs.readFileSync(path.join(src, 'pages/FarmPages.jsx'), 'utf8');
    for (const k of ['location-btn', '📍 Meri location lo', '✅ Location mil gayi', '⏳ Location le rahe hain',
      'Location ki permission nahi mili', 'Browser me Allow dabayein', 'ye optional hai',
      'navigator.geolocation.getCurrentPosition', 'timeout: 15000', "setLocState('done')", "setLocState('error')",
      'aria-live="polite"', 'Dashboard par asli LIVE mausam'])
      expect(farm).toContain(k);
    const css = fs.readFileSync(path.join(src, 'index.css'), 'utf8');
    for (const k of ['.btn-secondary:hover { background:#e8f2dc; color:#1e4d10; }',
      '.location-btn { background:#fff; color:#1e4d10;', '.location-btn:hover',
      '.location-btn-done { background:#3d7f21; color:#fff; }', '.location-msg-err'])
      expect(css).toContain(k);
  });
});

describe('menu 4 group me hai, lambi numbered list nahi', () => {
  it('App me MENU_GROUPS, number wala menu nahi', () => {
    const app = fs.readFileSync(path.join(src, 'App.jsx'), 'utf8');
    expect(app).toContain('MENU_GROUPS');
    expect(app).not.toContain('${step}. ${label}');
    const ctx = fs.readFileSync(path.join(src, 'context/AppContext.jsx'), 'utf8');
    expect(ctx).toContain("ai:'AI Photo Jaanch'");
    expect(ctx).toContain("ai:'AI Photo Check'");
    const other = fs.readFileSync(path.join(src, 'pages/OtherPages.jsx'), 'utf8');
    for (const k of ['DEMO bhav — asli bhav nahi', 'LIVE bhav — Agmarknet', 'jila ka bhav', 'cropHi', 'Kam se kam']) expect(other).toContain(k);
  });
});

describe('profile save ke baad agla step aur mausam button wajah', () => {
  it('save par bada message, khet jodo button, mausam auto farm aur hint', () => {
    const other = fs.readFileSync(path.join(src, 'pages/OtherPages.jsx'), 'utf8');
    for (const k of ['Profile save ho gaya!', '1. Khet jodo', 'to="/farms"', 'Dashboard par jayein', "setMsg('saved')"])
      expect(other).toContain(k);
    const ai = fs.readFileSync(path.join(src, 'pages/AiPages.jsx'), 'utf8');
    for (const k of ['Pehle khet jodo, fir mausam chalega', 'Upar khet chunein', 'Is khet ki location nahi hai',
      'c.data.items.find(f => f.latitude && f.longitude)'])
      expect(ai).toContain(k);
  });
});

import { FLOW_STEPS } from '../components/ui.jsx';
describe('pura flow iske baad ye', () => {
  it('Profile se Report tak sahi order, duplicate nahi, har step Hindi label', () => {
    const paths = FLOW_STEPS.map(s => s[0]);
    expect(paths).toEqual(['/profile','/farms','/crops','/beej','/paudha','/naap','/soil-weather','/spray','/sinchai','/ai','/activities','/harvest-sale','/upaj','/finance','/wazan','/mandi-market','/calendar','/schemes','/report','/notifications','/dashboard']);
    expect(new Set(paths).size).toBe(paths.length);
    for (const [, hi, en] of FLOW_STEPS) { expect(hi.length).toBeGreaterThan(3); expect(en.length).toBeGreaterThan(3); }
    const app = fs.readFileSync(path.join(src, 'App.jsx'), 'utf8');
    expect(app).toContain('<FlowNext pathname={location.pathname} />');
  });
});

describe('professional industry polish', () => {
  it('design system, app shell, footer version, print me header/footer hide', () => {
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    for (const k of ['Professional industry polish', '--brand-900', '.app-header', '.app-brand', '.navlink.active', 'prefers-reduced-motion']) expect(css).toContain(k);
    const app = fs.readFileSync(path.join(src, 'App.jsx'), 'utf8');
    for (const k of ['app-shell', 'app-header', 'app-brand', 'app-footer', 'AgroSetu AI v2027-01-02.1', 'DEMO saaf likha hai']) expect(app).toContain(k);
  });
});

describe('attractive polish', () => {
  it('dashboard hero, rang wale card, landing hero, print me sajawat hide', () => {
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    for (const k of ['Attractive polish', '.dashboard-hero::before', '.dashboard-action:nth-child(5)', '.dashboard-summary-card', '.landing-hero', '.landing-feature']) expect(css).toContain(k);
    const auth = fs.readFileSync(path.join(src, 'pages/AuthPages.jsx'), 'utf8');
    for (const k of ['landing-hero', 'landing-feature']) expect(auth).toContain(k);
  });
});

describe('duplicate hatao ek hi cheez, data save, AI chat', () => {
  it('dashboard par duplicate hisse nahi, AI aur data ek jagah', () => {
    const farm = fs.readFileSync(path.join(src, 'pages/FarmPages.jsx'), 'utf8');
    const dash = farm.slice(farm.indexOf('export function Dashboard'), farm.indexOf('export function Farms'));
    for (const gone of ['Paisa Chart','Bacha hua harvest','Recent Activity','Recent crops','Fasal Calendar — Aage Kya']) expect(dash).not.toContain(gone);
    for (const k of ['dashboard-one-place','AI se kuch bhi poochhein','Mera data save karein']) expect(dash).toContain(k);
    const ai = fs.readFileSync(path.join(src, 'pages/AiPages.jsx'), 'utf8');
    expect(ai).not.toContain('Recommendations / सलाह');
    for (const k of ['AI se kuch bhi poochhein','chat-chips','Sinchai kab karu?','save rahega','/ai/chat/history']) expect(ai).toContain(k);
    const other = fs.readFileSync(path.join(src, 'pages/OtherPages.jsx'), 'utf8');
    for (const k of ['Mera data save karein','Mera saara data download karein',"/my-data",'agrosetu-mera-data.json','Password is file me nahi aayega']) expect(other).toContain(k);
  });
});

describe('profile save ke baad step by step, wazan bori guide', () => {
  it('profile saved par 3 step aur ek bada click button, wazan guide', () => {
    const other = fs.readFileSync(path.join(src, 'pages/OtherPages.jsx'), 'utf8');
    for (const k of ['Ab bas ye 3 step karo','step-guide','yahi click karo','2. Fasal jodo','3. Mitti aur Mausam']) expect(other).toContain(k);
    const tools = fs.readFileSync(path.join(src, 'pages/ToolsPages.jsx'), 'utf8');
    for (const k of ['Wazan hisaab step by step','Har bori ka wazan ek line me likho','bori =','EXAMPLE_WEIGHTS']) expect(tools).toContain(k);
  });
});

describe('selection layak ek nazar me project', () => {
  it('hero me pura flow ek line me, AI duplicate nahi', () => {
    const farm = fs.readFileSync(path.join(src, 'pages/FarmPages.jsx'), 'utf8');
    for (const k of ['project-one-look','Khet → 🌱 Fasal','dekhte hi samajh jayega']) expect(farm).toContain(k);
    expect((farm.match(/AI se kuch bhi poochhein/g)||[]).length).toBe(1);
  });
});

import { MENU_GROUPS } from '../components/ui.jsx';
describe('menu 4 group 21 point', () => {
  it('20-25 nahi, 4 bade hisse, 21 point, duplicate nahi, flow me number nahi', () => {
    expect(MENU_GROUPS).toHaveLength(4);
    const items = MENU_GROUPS.flatMap(g => g[2]);
    expect(items).toHaveLength(21);
    expect(new Set(items.map(i => i[0])).size).toBe(21);
    expect(MENU_GROUPS.map(g => g[0])).toEqual(['🌾 Khet aur Fasal','🌦️ Mausam aur AI','💰 Paisa aur Mandi','🏛️ Yojana aur Report']);
    for (const [, hi] of FLOW_STEPS) expect(hi).not.toMatch(/^\d+\./);
    const app = fs.readFileSync(path.join(src, 'App.jsx'), 'utf8');
    for (const k of ['MENU_GROUPS','menu-groups','menu-group-title']) expect(app).toContain(k);
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    for (const k of ['.menu-groups','.menu-group-title']) expect(css).toContain(k);
  });
});

describe('bada hero image banner', () => {
  it('website khulte hi hero image, flow aur kya-kya-hota-hai chips', () => {
    const auth = fs.readFileSync(path.join(src, 'pages/AuthPages.jsx'), 'utf8');
    for (const k of ['hero-banner','hero-img','/hero-farm.svg','hero-overlay','hero-flow','hero-chips','Asli Mausam (LIVE)','Photo se AI Jaanch','Jila Mandi Bhav','Ek Page Report PDF']) expect(auth).toContain(k);
    const svg = fs.readFileSync(path.resolve(process.cwd(), 'public/hero-farm.svg'), 'utf8');
    expect(svg).toContain('<svg');
    expect(svg.length).toBeGreaterThan(2000);
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    for (const k of ['.hero-banner','.hero-img','.hero-overlay','.hero-chip']) expect(css).toContain(k);
  });
});

describe('har section ki apni image', () => {
  it('khet fasal mausam mandi yojana sab related image, file maujud', () => {
    const pages = ['FarmPages.jsx','AiPages.jsx','OtherPages.jsx','ReportPage.jsx','FinancePages.jsx','ToolsPages.jsx']
      .map(f => fs.readFileSync(path.join(src,'pages',f),'utf8')).join('\n');
    for (const img of ['khet','fasal','mausam','spray','ai','mandi','yojana','report','hisaab','wazan','calendar','katai','kaam','profile','suchna']) {
      expect(pages).toContain(`/sections/${img}.svg`);
      const svg = fs.readFileSync(path.resolve(process.cwd(), `public/sections/${img}.svg`), 'utf8');
      expect(svg).toContain('<svg'); expect(svg.length).toBeGreaterThan(500);
    }
    const ui = fs.readFileSync(path.join(src,'components/ui.jsx'),'utf8');
    expect(ui).toContain('section-img');
    const css = fs.readFileSync(path.resolve(process.cwd(),'src/index.css'),'utf8');
    expect(css).toContain('.section-img');
  });
});

describe('START file ek double-click', () => {
  it('backend frontend dono chalaye, browser khole, band na karne ki chetaavni', () => {
    const bat = fs.readFileSync(path.resolve(process.cwd(), '../START-AgroSetu.bat'), 'utf8');
    for (const k of ['AgroSetu BACKEND', 'npm start', 'AgroSetu FRONTEND', 'npm run dev', 'http://127.0.0.1:5173', 'band mat karna']) expect(bat).toContain(k);
    const readme = fs.readFileSync(path.resolve(process.cwd(), '../README.md'), 'utf8');
    expect(readme).toContain('START-AgroSetu.bat');
  });
});

describe('aaj paani dein ya nahi sinchai salah', () => {
  it('sinchai page bada faisla, wajah, sahi samay, demo teen haal, LIVE/DEMO sach', () => {
    const tools = fs.readFileSync(path.join(src, 'pages/ToolsPages.jsx'), 'utf8');
    for (const k of ['SinchaiAdvice', 'Aaj Paani Dein ya Nahi?', "api.get('/irrigation-advice'", "api.post('/irrigation-advice/check'",
      'sookhi-mitti', 'baarish-ane-wali', 'geeli-mitti', 'Mitti ki nami', 'Sahi samay', 'DEMO', 'LIVE']) expect(tools).toContain(k);
    const app = fs.readFileSync(path.join(src, 'App.jsx'), 'utf8');
    expect(app).toContain('path="/sinchai"');
    const ui = fs.readFileSync(path.join(src, 'components/ui.jsx'), 'utf8');
    expect(ui).toContain("'/sinchai', 'Paani Salah'");
    const farm = fs.readFileSync(path.join(src, 'pages/FarmPages.jsx'), 'utf8');
    expect(farm.split("'/sinchai'").length - 1).toBe(2);
  });
});

describe('beej hisaab', () => {
  it('beej page fasal, size, DEMO sach aur packet confirm', () => {
    const tools = fs.readFileSync(path.join(src, 'pages/ToolsPages.jsx'), 'utf8');
    for (const k of ['BeejHisaab', 'Beej Kitna Lagega', "api.post('/seed-calc'", 'DEMO']) expect(tools).toContain(k);
    const app = fs.readFileSync(path.join(src, 'App.jsx'), 'utf8');
    expect(app).toContain('path="/beej"');
    const ui = fs.readFileSync(path.join(src, 'components/ui.jsx'), 'utf8');
    expect(ui).toContain("'/beej', 'Beej Hisaab'");
  });
});

describe('paudha hisaab', () => {
  it('paudha page size, doori, DEMO sach aur medh note', () => {
    const tools = fs.readFileSync(path.join(src, 'pages/ToolsPages.jsx'), 'utf8');
    for (const k of ['PaudhaHisaab', 'Kul Paudhe Kitne', "api.post('/plant-calc'", 'DEMO', 'paudha-row', 'paudha-plant']) expect(tools).toContain(k);
    const app = fs.readFileSync(path.join(src, 'App.jsx'), 'utf8');
    expect(app).toContain('path="/paudha"');
    const ui = fs.readFileSync(path.join(src, 'components/ui.jsx'), 'utf8');
    expect(ui).toContain("'/paudha', 'Paudha Hisaab'");
  });
});

describe('khet naap hisaab', () => {
  it('naap page lambai chaudi, DEMO sach', () => {
    const tools = fs.readFileSync(path.join(src, 'pages/ToolsPages.jsx'), 'utf8');
    for (const k of ['KhetNaap', 'Khet Kitna Bada', "api.post('/land-calc'", 'DEMO', 'naap-length', 'naap-width']) expect(tools).toContain(k);
    const app = fs.readFileSync(path.join(src, 'App.jsx'), 'utf8');
    expect(app).toContain('path="/naap"');
    const ui = fs.readFileSync(path.join(src, 'components/ui.jsx'), 'utf8');
    expect(ui).toContain("'/naap', 'Khet Naap'");
  });
});

describe('upaj andaz hisaab', () => {
  it('upaj page size, per acre andaz, DEMO sach', () => {
    const tools = fs.readFileSync(path.join(src, 'pages/ToolsPages.jsx'), 'utf8');
    for (const k of ['UpajHisaab', 'Kul Upaj Kitni', "api.post('/yield-calc'", 'DEMO', 'upaj-area', 'upaj-per-acre', 'upaj-rate']) expect(tools).toContain(k);
    const app = fs.readFileSync(path.join(src, 'App.jsx'), 'utf8');
    expect(app).toContain('path="/upaj"');
    const ui = fs.readFileSync(path.join(src, 'components/ui.jsx'), 'utf8');
    expect(ui).toContain("'/upaj', 'Upaj Andaz'");
  });
});

describe('khad bori hisaab', () => {
  it('khad page size, per acre khad, bori, DEMO sach', () => {
    const tools = fs.readFileSync(path.join(src, 'pages/ToolsPages.jsx'), 'utf8');
    for (const k of ['KhadHisaab', 'Kitni Bori Lagegi', "api.post('/khad-calc'", 'DEMO', 'khad-area', 'khad-per-acre', 'khad-bag-kg', 'khad-price']) expect(tools).toContain(k);
    const app = fs.readFileSync(path.join(src, 'App.jsx'), 'utf8');
    expect(app).toContain('path="/khad"');
    const ui = fs.readFileSync(path.join(src, 'components/ui.jsx'), 'utf8');
    expect(ui).toContain("'/khad', 'Khad Bori Hisaab'");
  });
});

describe('mazdoor hisaab', () => {
  it('mazdoor page sankhya, din, mazdoori, DEMO sach', () => {
    const tools = fs.readFileSync(path.join(src, 'pages/ToolsPages.jsx'), 'utf8');
    for (const k of ['MajdoorHisaab', 'Kul Kharcha Kitna', "api.post('/majdoor-calc'", 'DEMO', 'majdoor-workers', 'majdoor-days', 'majdoor-wage', 'majdoor-extra']) expect(tools).toContain(k);
    const app = fs.readFileSync(path.join(src, 'App.jsx'), 'utf8');
    expect(app).toContain('path="/majdoor"');
    const ui = fs.readFileSync(path.join(src, 'components/ui.jsx'), 'utf8');
    expect(ui).toContain("'/majdoor', 'Mazdoor Hisaab'");
  });
});

describe('bhandaran hisaab', () => {
  it('bhandaran page quintal, mahine, kiraya, DEMO sach', () => {
    const tools = fs.readFileSync(path.join(src, 'pages/ToolsPages.jsx'), 'utf8');
    for (const k of ['BhandaranHisaab', 'Godown Kiraya Kitna', "api.post('/bhandaran-calc'", 'DEMO', 'bhandaran-quintal', 'bhandaran-months', 'bhandaran-rate', 'bhandaran-extra']) expect(tools).toContain(k);
    const app = fs.readFileSync(path.join(src, 'App.jsx'), 'utf8');
    expect(app).toContain('path="/bhandaran"');
    const ui = fs.readFileSync(path.join(src, 'components/ui.jsx'), 'utf8');
    expect(ui).toContain("'/bhandaran', 'Bhandaran Hisaab'");
  });
});

describe('dhulai hisaab', () => {
  it('dhulai page quintal, chakkar, kiraya, DEMO sach', () => {
    const tools = fs.readFileSync(path.join(src, 'pages/ToolsPages.jsx'), 'utf8');
    for (const k of ['DhulaiHisaab', 'Mandi Le Jaane Ka Kharcha Kitna', "api.post('/dhulai-calc'", 'DEMO', 'dhulai-quintal', 'dhulai-trips', 'dhulai-rate', 'dhulai-extra']) expect(tools).toContain(k);
    const app = fs.readFileSync(path.join(src, 'App.jsx'), 'utf8');
    expect(app).toContain('path="/dhulai"');
    const ui = fs.readFileSync(path.join(src, 'components/ui.jsx'), 'utf8');
    expect(ui).toContain("'/dhulai', 'Dhulai Hisaab'");
  });
});

describe('AI chat fix: jawab/error chat ke paas, chip se seedha sawal', () => {
  it('chatBusy, chatErr, allSettled load aur chip send', () => {
    const ai = fs.readFileSync(path.join(src, 'pages/AiPages.jsx'), 'utf8');
    for (const k of ['chatBusy', 'chatErr', 'Jawab aa raha hai', 'Promise.allSettled', 'sendChat(null, q)', 'timeout: 30000']) expect(ai).toContain(k);
  });
});

describe('website chal nahi rahi fix', () => {
  it('safed screen nahi, strict port, START file ready check karke browser khole', () => {
    const main = fs.readFileSync(path.join(src, 'main.jsx'), 'utf8');
    for (const k of ['ErrorBoundary', 'Dobara try karo', 'START-AgroSetu.bat']) expect(main).toContain(k);
    const vite = fs.readFileSync(path.resolve(process.cwd(), 'vite.config.js'), 'utf8');
    expect(vite).toContain('strictPort: true');
    const start = fs.readFileSync(path.resolve(process.cwd(), '..', 'START-AgroSetu.bat'), 'utf8');
    for (const k of ['SAB READY HAI', '127.0.0.1:5000/api/health', 'Purani window khud band', 'clean-old-agrosetu.ps1', '2027-01-02.1']) expect(start).toContain(k);
  });
});

describe('website phir check: purana login aur preview proxy fix', () => {
  it('401 par app login par jaye, preview me bhi api proxy, START port pakka', () => {
    const api = fs.readFileSync(path.join(src, 'api.js'), 'utf8');
    expect(api).toContain('agrosetu-session-expired');
    const ctx = fs.readFileSync(path.join(src, 'context/AppContext.jsx'), 'utf8');
    expect(ctx).toContain("addEventListener('agrosetu-session-expired'");
    const vite = fs.readFileSync(path.resolve(process.cwd(), 'vite.config.js'), 'utf8');
    expect(vite).toContain('preview:');
    expect(vite).toContain('proxy }');
    const start = fs.readFileSync(path.resolve(process.cwd(), '..', 'START-AgroSetu.bat'), 'utf8');
    for (const k of ['set PORT=5000', 'npm ls --depth=0']) expect(start).toContain(k);
  });
});

describe('START foolproof: purani window khud band', () => {
  it('clean script sirf AgroSetu node band kare, dusra program nahi', () => {
    const clean = fs.readFileSync(path.resolve(process.cwd(), '..', 'scripts/clean-old-agrosetu.ps1'), 'utf8');
    for (const k of ['5000, 5173', 'server\\.js|vite', 'Stop-Process', 'dusra program']) expect(clean).toContain(k);
  });
});

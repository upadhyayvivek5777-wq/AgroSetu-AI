import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { googleClientId } from '../googleAuth.js';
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
    for (const r of ['/dashboard','/farms','/crops','/soil-weather','/ai','/activities','/harvest-sale','/finance','/mandi-market','/schemes','/notifications','/profile','/admin','/login','/register','/forgot-password'])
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
  it('report route + print CSS + CSV download present', () => {
    expect(read('App.jsx')).toContain('path="/report"');
    const rep = read('pages/ReportPage.jsx');
    for (const k of ['window.print', 'print-area', 'downloadCsv', '/reports/finance', '/reports/crop/']) expect(rep).toContain(k);
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    expect(css).toContain('@media print');
  });
  it('password strength, show/hide, confirm password present', () => {
    expect(read('components/ui.jsx')).toContain('PasswordField');
    const auth = read('pages/AuthPages.jsx');
    for (const k of ['reg-confirm-password', 'reset-confirm-password', 'showStrength', 'do not match']) expect(auth).toContain(k);
  });
  it('delete options present everywhere', () => {
    const all = allFiles(src).map(f => fs.readFileSync(f, 'utf8')).join('\n');
    for (const k of ['/soil/', '/expenses/', '/harvests/', '/sales/', '/marketplace/', '/notifications', '/ai/diagnoses/', '/ai/chat/history', '/ai/chat/messages/', '/recommendations/', '/auth/account', 'ConfirmDialog'])
      expect(all).toContain(k);
  });
  it('search/filter/sort + dashboard chart present', () => {
    const all = allFiles(src).map(f => fs.readFileSync(f, 'utf8')).join('\n');
    for (const k of ['crop-search', 'mandi-sort', 'market-search', 'BarChart', 'recentActivity', 'remainingHarvest', 'weather-day'])
      expect(all).toContain(k);
  });
});

describe('Continue with Google + Forgot password', () => {
  it('google client id helper: unconfigured empty, configured trimmed', () => {
    expect(googleClientId({})).toBe('');
    expect(googleClientId({ VITE_GOOGLE_CLIENT_ID: '  abc.apps.googleusercontent.com ' })).toBe('abc.apps.googleusercontent.com');
    expect(googleClientId({ VITE_GOOGLE_CLIENT_ID: '   ' })).toBe('');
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
      'Password reset code bhejein', 'Set new password / Naya password set karein', 'to="/login"', 'Pehle email dal kar reset code mangein'])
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

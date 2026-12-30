import axios from 'axios';
// VITE_API_URL galat likha ho (jaise http://localhost:5000 bina /api ke)
// to register /auth/register par jaakar 404 deta tha. Ab /api apne aap jud jayega.
export function resolveApiBase(raw) {
  const v = String(raw || '').trim().replace(/\/$/, '');
  if (!v) return '/api';
  if (v === '/api' || v.endsWith('/api')) return v;
  return v + '/api';
}
const api = axios.create({ baseURL: resolveApiBase(import.meta.env.VITE_API_URL) });
api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem('agrosetu_token');
  if (t) cfg.headers.Authorization = 'Bearer ' + t;
  return cfg;
});
// Har failed request console me saaf dikhegi: kaunsi page/action, method,
// path aur status. Password/token kabhi log nahi hota.
export function actionName(url = '') {
  const u = String(url);
  const map = [
    ['/auth/google', 'Google login'], ['/auth/login', 'Login'], ['/auth/register', 'Register'],
    ['/auth/forgot-password', 'Forgot password'], ['/auth/reset-password', 'Naya password'],
    ['/auth/me', 'Login check'], ['/auth/account', 'Account delete'], ['/auth/logout', 'Logout'],
    ['/dashboard', 'Dashboard'], ['/finance/summary', 'Paisa hisaab'], ['/profile', 'Profile'],
    ['/notifications', 'Suchna (notifications)'], ['/weather', 'Mausam'], ['/mandi', 'Mandi'],
    ['/marketplace', 'Bazaar (marketplace)'], ['/schemes', 'Sarkari yojana'], ['/wazan', 'Wazan Hisaab'],
    ['/crop-calendar', 'Fasal Calendar'], ['/spray-advice', 'Spray salah'], ['/farms', 'Khet'], ['/fields', 'Plot'], ['/crops', 'Fasal'],
    ['/soil', 'Mitti'], ['/activities', 'Kaam-kaaj'], ['/expenses', 'Kharch'], ['/harvests', 'Katai'],
    ['/sales', 'Bikri'], ['/recommendations', 'Salah'], ['/ai/chat', 'AI chat'], ['/ai/analyze-image', 'Photo jaanch'],
    ['/ai/diagnoses', 'Photo jaanch'], ['/reports', 'Report'], ['/history', 'Fasal history'],
    ['/admin', 'Admin'], ['/health', 'Backend check'], ['/locations', 'Rajya-jila list'], ['/config', 'App setting'],
  ];
  const hit = map.find(([k]) => u.includes(k));
  return hit ? hit[1] : 'Ye page';
}
api.interceptors.response.use(
  (r) => {
    const path = r?.config?.url || '';
    if (String(path).includes('/auth/register')) console.log('✅ AgroSetu AI Register success | POST /auth/register | status:', r.status);
    if (String(path).includes('/auth/login')) console.log('✅ AgroSetu AI Login success | POST /auth/login | status:', r.status);
    if (String(path).includes('/auth/google')) console.log('✅ AgroSetu AI Google login success | POST /auth/google | status:', r.status);
    return r;
  },
  (e) => {
    const method = String(e?.config?.method || 'get').toUpperCase();
    const path = e?.config?.url || 'pata nahi';
    const status = e?.response?.status || 'jawab nahi aaya';
    console.warn(`⚠️ AgroSetu AI fail: ${actionName(path)} | ${method} ${path} | status: ${status}`);
    // Purana login token (backend restart/database badalne ke baad) apne aap
    // saaf ho jayega, taaki user dobara login karke aage badh sake.
    if (e?.response?.status === 401 && !String(path).includes('/auth/login') && !String(path).includes('/auth/google')) {
      localStorage.removeItem('agrosetu_token');
      localStorage.removeItem('agrosetu_user');
      // Sirf storage saaf karna kaafi nahi tha: screen par purana user
      // bana rehta tha aur har page error deta tha. App ko batao taaki
      // wo turant login page par le jaye.
      window.dispatchEvent(new Event('agrosetu-session-expired'));
    }
    return Promise.reject(e);
  },
);
// Backend version sirf jankari ke liye hai. Warning tabhi dikhegi jab
// backend 3 baar try karne par bhi bilkul na mile. Backend chal raha ho
// (chahe purana version ho) to galat "purana ya band" warning nahi aayegi.
export const REQUIRED_API_VERSION = 14;
export const OLD_BACKEND_MSG = 'Backend band hai. Pehle backend terminal chalao, fir page dobara kholo.';
export const errMsg = (e) => {
  const status = e?.response?.status;
  const serverMsg = e?.response?.data?.error;
  const action = actionName(e?.config?.url || '');
  if (status === 401 && !String(e?.config?.url || '').includes('/auth/login') && !String(e?.config?.url || '').includes('/auth/google'))
    return 'Purana login khatm ho gaya hai. Dobara login karo, fir ' + action + ' chalega. / Session expired, please login again.';
  if (serverMsg) return serverMsg;
  if (status === 404)
    return action + ' nahi chala. Backend purana hai: git pull karke backend restart karo.';
  if (!e?.response)
    return action + ' nahi chala. Backend band hai: backend terminal chalao, fir dobara try karo.';
  return action + ' me kuch galat ho gaya, dobara try karo. / Something went wrong in ' + action + ', please try again.';
};
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let backendOkLogged = false;
export async function checkBackend(attempts = 3) {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const r = await api.get('/health', { timeout: 4000 });
      // Backend jawab de raha hai to wo chal raha hai — version purana
      // hone par bhi warning nahi, login/register/Google chalte rahenge.
      if (r.data?.ok) {
        if (!backendOkLogged) { backendOkLogged = true; console.log(`✅ AgroSetu AI backend OK chal raha hai | version: ${r.data.version || 'purana'} | apiVersion: ${r.data.apiVersion || 0} | Google: ${r.data.googleOAuth || 'pata nahi'}`); }
        return { ok: true, old: false, apiVersion: Number(r.data.apiVersion || 0) };
      }
    } catch { /* backend restart ho raha ho sakta hai, dobara try karo */ }
    if (attempt < attempts) await wait(attempt * 800);
  }
  backendOkLogged = false;
  console.warn('⚠️ AgroSetu AI backend se sampark nahi hua. Backend terminal chalao.');
  return { ok: false, old: false, unreachable: true };
}
export default api;

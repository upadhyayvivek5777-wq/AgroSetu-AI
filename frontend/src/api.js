import axios from 'axios';
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });
api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem('agrosetu_token');
  if (t) cfg.headers.Authorization = 'Bearer ' + t;
  return cfg;
});
// Backend version sirf jankari ke liye hai. Warning tabhi dikhegi jab
// backend 3 baar try karne par bhi bilkul na mile. Backend chal raha ho
// (chahe purana version ho) to galat "purana ya band" warning nahi aayegi.
export const REQUIRED_API_VERSION = 5;
export const OLD_BACKEND_MSG = 'Backend se sampark nahi ho raha. Backend terminal chalao, fir ye page dobara kholo. / Cannot reach the backend. Start the backend terminal, then reload this page.';
export const errMsg = (e) => {
  const status = e?.response?.status;
  const serverMsg = e?.response?.data?.error;
  if (serverMsg) return serverMsg;
  if (status === 404) return 'Ye jankari nahi mili. Dobara try karo. / This information was not found. Please try again.';
  if (!e?.response) return 'Backend se sampark nahi ho raha. Backend terminal chalao, fir dobara try karo. / Cannot reach the backend. Start the backend terminal, then try again.';
  return 'Kuch galat ho gaya, dobara try karo. / Something went wrong, please try again.';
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

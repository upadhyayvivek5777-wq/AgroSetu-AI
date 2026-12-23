import axios from 'axios';
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });
api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem('agrosetu_token');
  if (t) cfg.headers.Authorization = 'Bearer ' + t;
  return cfg;
});
// Backend ka naya version. Purana backend chal raha ho to login page par
// simple Hindi warning dikhti hai, technical 404 nahi.
export const REQUIRED_API_VERSION = 2;
export const OLD_BACKEND_MSG = 'Backend purana ya band hai. Dono terminal band karke naya code lo, fir pehle backend chalao, fir frontend. / Backend is old or stopped. Close both terminals, take the latest code, start backend first, then frontend.';
export const errMsg = (e) => {
  const status = e?.response?.status;
  const serverMsg = e?.response?.data?.error;
  if (status === 404) return OLD_BACKEND_MSG;
  if (!e?.response) return 'Backend band lag raha hai. Pehle backend terminal chalao, fir dobara try karo. / Backend seems stopped. Start the backend terminal first, then try again.';
  if (serverMsg) return serverMsg;
  return 'Kuch galat ho gaya, dobara try karo. / Something went wrong, please try again.';
};
export async function checkBackend() {
  try {
    const r = await api.get('/health', { timeout: 4000 });
    if (!r.data?.ok || Number(r.data.apiVersion || 0) < REQUIRED_API_VERSION) return { ok: false, old: true };
    return { ok: true, old: false };
  } catch { return { ok: false, old: true }; }
}
export default api;

import axios from 'axios';
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });
api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem('agrosetu_token');
  if (t) cfg.headers.Authorization = 'Bearer ' + t;
  return cfg;
});
export const errMsg = (e) => e?.response?.data?.error || e?.message || 'Something went wrong / Kuch galat ho gaya';
export default api;

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// strictPort: 5173 busy ho to Vite chupchaap 5174 par nahi jayega.
// Warna browser purani 5173 wali website kholta tha aur lagta tha
// website chal nahi rahi. Ab error saaf dikhega: purani window band karo.
// preview (build wali website) me bhi wahi proxy: pehle preview me
// /api backend tak nahi jata tha, website khulti thi par login/chat fail hota tha.
const proxy = { '/api': 'http://127.0.0.1:5000' };
export default defineConfig({ plugins: [react()], server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy }, preview: { host: '127.0.0.1', port: 5173, strictPort: true, proxy }, test: { environment: 'node' } });

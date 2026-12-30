import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// strictPort: 5173 busy ho to Vite chupchaap 5174 par nahi jayega.
// Warna browser purani 5173 wali website kholta tha aur lagta tha
// website chal nahi rahi. Ab error saaf dikhega: purani window band karo.
export default defineConfig({ plugins: [react()], server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy: { '/api': 'http://127.0.0.1:5000' } }, test: { environment: 'node' } });

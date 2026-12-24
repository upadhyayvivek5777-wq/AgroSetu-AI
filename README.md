# 🌱 AgroSetu AI — Intelligent Smart Farming, Crop Intelligence & Agricultural Marketplace Ecosystem

Connected ecosystem: **Farmer → Farm → Field → Soil → Crop → Weather → AI Analysis → Recommendations → Monitoring → Harvest → Mandi → Sale → Income → History**

Built for Vivek Upadhyay. Requirements baseline: Kisan Mandi Saathi AI SRS v1.0 (23 Dec 2026), implemented under the name **AgroSetu AI** everywhere.

## ⭐ Selection Highlights (Viva ke liye)

Ek hi app me kisan ka pura safar: **khet → fasal → mitti → mausam → AI jaanch → salah → katai → wazan hisaab → bikri → munafa**.
Ye sirf form-bharne wali website nahi hai — har hisaab code me hota hai aur test se sabit hai.

| Khaas baat | Kyu khaas hai |
|---|---|
| ⚖️ **Wazan Hisaab** | Bori-bori wazan likho, total kg/quintal/paisa turant. Asli example: 15 bori = 1112.6 kg = 11 quintal 12.6 kg = ₹27,815 @ ₹2,500/quintal. Slip print bhi hoti hai. |
| 📅 **Fasal Calendar** | Buwai date se fasal ke din, stage, katai countdown aur yaad-dihani apne aap. |
| 💨 **Aaj Spray Karein ya Nahi?** | Mausam (hawa, baarish, garmi) dekh kar bada faisla: spray karein ya ruk jayein, wajah, sahi samay subah/shaam aur safety. Khet ki location ho to Open-Meteo asli LIVE mausam bada tapman ke saath, na ho to location dalne ko bolta hai aur demo sirf alag button se DEMO badge ke saath. Dawa ki exact matra kabhi nahi, label padhne ki salah. |
| 🗺️ **Rajya-Jila** | 36 rajya/UT, 769 jile. Uttar Pradesh chuno to 75 jile, Karnataka chuno to uske jile. Rajya chuno, fir jila dropdown se chuno. Alag search box nahi hai. |
| 📸 **Photo Bimari Jaanch** | Camera/photo se jaanch + khad ki kami (N-Urea/P/K). Demo mode saaf likha, dawa ki exact matra kabhi nahi. |
| 🌡️ **Temperature Proper** | Dashboard aur Spray page par bada tapman °C me, aaj ka min/max, mehsoos hone wala tapman, nami, baarish ka chance aur hawa ki speed. Asli Open-Meteo mausam par **🟢 LIVE** badge, demo par **DEMO** badge saaf. Location na ho ya mausam na mile to manmani tapman bilkul nahi — location dalne ko bolta hai, demo sirf alag button se. |
| 🛡️ **Oversell Rok** | Katai se zyada bikri code rok deta hai. Dusre kisan ka data koi nahi dekh sakta (403 test). |
| ▶️ **Demo Mode** | Dashboard par bada **Demo Chalao** button. Ek click me guided 2-minute flow: Mausam → Photo Jaanch → Spray salah → Wazan Hisaab 1112.6 kg / ₹27,815 → Sarkari Yojana. Har step par bolne wali simple Hindi/English line, Next/Back aur aakhir me summary. Demo data DEMO likha hai, asli data save/badla/delete nahi hota. |
| 🧪 **106 Test Pass** | Backend 78/78 + Frontend 28/28 + build pass. Har feature ka test hai. |

**Demo flow (2 minute me dikhayein):** Login (farmer@agrosetu.in / farmer123) → Dashboard par bada **▶️ Demo Chalao** button → har step par bolne wali line padho, Agla step dabao → Mausam, Photo Jaanch, Spray salah, Wazan Hisaab ₹27,815, Sarkari Yojana → aakhir me summary. Asli data nahi badlega.

**Screenshot description:** Dashboard par bada Hindi swagat, Aaj Ka Haal, aaj ka mausam card, Photo Jaanch/Wazan Hisaab/Fasal Calendar/Sarkari Yojana/Aaj Spray Karein ya Nahi? ke 5 bade button aur saaf hisaab dikhta hai. Login page saaf hai, koi technical text nahi. Har page Hindi/English dono me hai.

**Architecture ek line me:** React frontend → Express API (JWT + ownership check) → MongoDB ya in-memory fallback; mausam Open-Meteo se, AI Gemini (key ho to) warna saaf-labelled demo. Detail: [ARCHITECTURE.md](ARCHITECTURE.md)

## How to Run (exact commands)

Terminal 1 — Backend:
```bash
cd ~/workspace/AgroSetu-AI/backend
npm install
npm start
# AgroSetu AI backend running on http://localhost:5000
```

Terminal 2 — Frontend:
```bash
cd ~/workspace/AgroSetu-AI/frontend
npm install
npm run dev
# Open http://localhost:5173
```

No MongoDB Atlas / Google / Gemini key is needed to run locally.

## Demo Logins (demo data is labelled DEMO in the UI)

| Role | Email | Password |
|---|---|---|
| Farmer | farmer@agrosetu.in | farmer123 |
| Admin | admin@agrosetu.in | admin123 |
| Expert | expert@agrosetu.in | expert123 |

## Environment Variables

Backend `backend/.env` (see `backend/.env.example`): `PORT`, `JWT_SECRET`, `MONGODB_URI` (optional), `GEMINI_API_KEY` + `GEMINI_MODEL=gemini-2.5-flash` (optional, backend only), `GOOGLE_CLIENT_ID` (optional override; public default Client ID code me hai, fresh clone bina .env ke Google button chalu), `CORS_ORIGIN`.
Frontend `frontend/.env` (see `frontend/.env.example`): `VITE_API_URL` (empty in dev; Vite proxies `/api` to 127.0.0.1:5000 (Windows localhost dikkat se bachne ke liye)), `VITE_GOOGLE_CLIENT_ID` (optional override; public default Client ID code me hai, .env step nahi chahiye).

## Tech Stack

- Frontend: React + Vite + Tailwind CSS + React Router + Axios, mobile-first, Hindi/English toggle
- Backend: Node.js + Express
- Database: MongoDB Atlas via Mongoose (18 master-prompt models + ChatMessage for chat history) when `MONGODB_URI` is set; otherwise in-memory fallback store
- Auth: JWT + bcryptjs password hashing, roles farmer/expert/admin, rate-limited login/reset, single-use reset tokens
- AI: Google Gemini via `@google/genai`, backend only; labelled demo-mode AI without a key
- Weather: Open-Meteo genuine free API (no key), failure shows "unavailable", never fake weather

## Feature Status

| Feature | Status |
|---|---|
| Register / login / logout / forgot+reset password | ✅ Implemented & live-tested 23 Dec 2026: chhota register (sirf naam/email/password, baaki profile baad me) → forgot → demo reset code → reset → new password login OK, old password rejected, code single-use, unknown email same message (reset email is demo preview locally — no email provider) |
| Continue with Google | ✅ Public default Client ID frontend+backend code me hai (secret nahi), fresh clone bina .env ke button chalu; env var se override ho sakta hai. Backend token verification mock-tested; live Google account login Vivek PC par confirm baki, localhost:5173 authorised origin chahiye |
| Roles farmer/expert/admin + ownership isolation | ✅ Implemented & tested |
| Farmer profile + Hindi/English toggle | ✅ Implemented |
| Farm + field CRUD, GPS button | ✅ Implemented & tested |
| Crop cycles + stage update | ✅ Implemented & tested |
| Soil readings manual entry with validation/units | ✅ Implemented & tested |
| Weather by farm GPS (Open-Meteo live) | ✅ Implemented; live API verified 23 Dec 2026 |
| Crop photo AI analysis — camera capture (permission button) + upload, preview/retake/remove, disease + khad ki kami (N-Urea/P/K from soil) sections, thumbnail history | ✅ Demo mode tested; ⚙️ live Gemini needs `GEMINI_API_KEY` (mock-tested, not live-tested) |
| AI farming assistant chat + voice input/output (browser support) | ✅ Demo mode tested; ⚙️ live Gemini needs key |
| Recommendations (crop+soil+weather+stage rules), accept/dismiss/complete | ✅ Implemented & tested |
| Activities + expenses | ✅ Implemented & tested |
| Harvest partial + remaining qty, sale gross/net, oversell prevention | ✅ Implemented & tested |
| Financial dashboard + charts, recent activity, remaining/low-stock harvest | ✅ Implemented & tested |
| Report page: finance + crop report, print (print CSS) + CSV download, same calc as dashboard | ✅ Implemented & tested |
| Delete everywhere: farm/field/crop/soil/activity/expense/harvest/sale/listing/notification/chat message+clear/analysis/recommendation/account (password + type DELETE), cascade, ownership 403 | ✅ Implemented & tested |
| Search/filter/sort: crops, mandi, marketplace | ✅ Implemented & tested |
| Password strength meter, show/hide, confirm password, Hindi/English validation | ✅ Implemented & tested |
| Logout session invalidation | ✅ Implemented & tested |
| Mandi search | ⚠️ DEMO prices only, clearly labelled — live mandi feed not connected, prices never fabricated as live |
| Marketplace, verified vs unverified seller | ✅ Implemented (no payments) |
| Government schemes with official links | ✅ Implemented (no eligibility guarantee, no application submission) |
| Notifications + monitoring reminders | ✅ Implemented |
| Crop history timeline | ✅ Implemented & tested |
| Wazan Hisaab (bag weights → kg/quintal/money, save/history/delete/print slip) | ✅ Implemented & tested 23 Dec 2026: 15-bag example 1112.6 kg = ₹27,815 @ ₹2,500/quintal, server-side calculation, ownership 403 |
| Fasal Calendar (sowing date → crop age, stage, harvest countdown, reminder) | ✅ Implemented & tested; general reminder only, field check note shown |
| Rajya-Jila dropdown (36 states/UTs, 769 districts, sirf dropdown, search box nahi) | ✅ Profile/farm/mandi filter me; state-district pair server par validate hota hai; default Uttar Pradesh / Bhadohi |
| Farmer-first Dashboard | ✅ Bada Hindi swagat, Aaj Ka Haal, farm location se mausam card, 4 bade button (Photo Jaanch, Wazan Hisaab, Fasal Calendar, Sarkari Yojana), mobile/desktop saaf layout, duplicate shortcut nahi |
| Admin dashboard, users, audit logs | ✅ Implemented & tested |
| MongoDB Atlas | ⚙️ Mongoose models ready; needs `MONGODB_URI` (not live-tested without Atlas) |
| Email/OTP verification, payments, sensors/IoT, satellite | ❌ Not implemented — needs providers/hardware |

## Continue with Google — koi .env step nahi

Public Google Client ID code me default hai (Client ID secret nahi hoti; client secret is project ko chahiye hi nahi). Fresh clone / `git pull` ke baad sirf backend + frontend restart karo, Google button dikhega. Apni alag Client ID use karni ho to `GOOGLE_CLIENT_ID` (backend) aur `VITE_GOOGLE_CLIENT_ID` (frontend) env var se override kar sakte ho. Google console me authorised JavaScript origin `http://localhost:5173` hona chahiye. Check: http://localhost:5000/api/health par `googleOAuth: "configured"` dikhega.

## Gemini API Key Kaise Dalein (Vivek ke liye exact steps)

1. Google AI Studio (aistudio.google.com) se apni Gemini API key banao/copy karo. Key kisi ko chat me mat bhejo.
2. `backend/.env.example` ko copy karke `backend/.env` banao:
   ```bash
   cd ~/workspace/AgroSetu-AI/backend
   cp .env.example .env
   ```
3. `backend/.env` me ye line apni key se bharo (key sirf backend me, frontend me kabhi nahi):
   ```
   GEMINI_API_KEY=<redacted>
   GEMINI_MODEL=gemini-2.5-flash
   ```
4. Backend restart karo: `npm start`. Fir `http://localhost:5000/api/health` kholo — `aiMode: "gemini"` dikhega.
5. Bina key ke `aiMode: "demo"` rahega aur AI result par DEMO MODE saaf likha aayega. Gemini call fail ho to bhi labelled demo fallback aayega, app crash nahi hoga, jhoothi bimari nahi batayega.

## Honest Limits

- Without `MONGODB_URI`, data is in-memory and **resets on backend restart**. Demo seed reloads each start.
- Without `GEMINI_API_KEY`, AI analysis/chat is **rule-based demo mode**, clearly labelled. It is not a real diagnosis.
- AI never guarantees disease diagnosis and never gives chemical dosage.
- Mandi prices are demo data. Do not use them for a real sale decision.
- Forgot-password does not send real email locally; demo reset code preview is shown only outside production, and the code auto-fills in the reset form. Live-checked 23 Dec 2026 (chhota register (sirf naam/email/password, baaki profile baad me) → forgot → reset → new login OK, old rejected, code single-use, unknown email same message).
- Continue with Google: public default Client ID code me hai, bina .env ke button chalu, backend token jaanch mock-test pass; live Google account login Vivek PC par confirm baki (localhost:5173 authorised origin). Email-password login bhi pura chalta hai.

## Tests (actually run)

```bash
cd backend && npm test     # 78/78 passed (node:test)
cd frontend && npm test    # 28/28 passed (vitest UI audit: duplicate IDs, routes, i18n keys, button types, camera UI, report/print, password UI, delete options, search/chart, no technical text in UI, Google button, forgot UI, wazan calc, state-district mapping, dashboard shortcuts, chhota register + profile baad me banner, backend warning retry fix, 404 par page ka naam + failed route console log, sarkari yojana search/category, e.g. text hata diya, register flow proxy/CORS fix, search district hata diya sirf dropdown, location optional button, farmer-first dashboard bade button + mausam card, aaj spray karein ya nahi bada faisla + demo teen din, temperature proper bada tapman min/max LIVE/DEMO badge, demo mode guided 2-minute flow Next/Back summary asli data safe, full audit har page Hindi/English saaf label error technical naam nahi)
cd frontend && npm run build  # Vite build passed
```

Backend tests cover: health, login/register/duplicate, unauthenticated block, farm→field→crop chain, data isolation (403 for other farmer), soil validation, recommendations, AI demo labelling/no-dosage, chat context, weather failure handling (mocked) + success parsing, harvest partial sale, oversell prevention, gross/net finance, reset-token single use/expiry/unknown-email, mandi demo labelling, schemes, marketplace verified flag, admin role protection, Google unconfigured 501 + configured mock-verify (new user, repeat login, account link, wrong audience/expired/unverified rejected), history timeline, wazan hisaab (15-bag example, validation, ownership, delete), fasal calendar (days/stage/countdown), state-district data (36 states, UP 75 districts, Prayagraj/Bhadohi, wrong pair rejected), mandi state/district filter.

Live check executed: register → farm → field → crop → soil → **live Open-Meteo weather (Bhadohi 18.6°C, humidity 76%)** → recommendations → AI demo → harvest 20 quintal → sale 12 @ ₹2,300 = ₹27,600 gross, remaining 8 → oversell blocked → finance net ₹26,000.

## Folder Structure

```
AgroSetu-AI/
├── backend/
│   ├── src/
│   │   ├── server.js        # start: DB connect + seed + listen
│   │   ├── app.js           # all API routes
│   │   ├── db.js            # Mongoose / in-memory data layer
│   │   ├── seed.js          # labelled demo data + demo logins
│   │   ├── data.js          # demo mandi/marketplace, govt schemes
│   │   ├── models/index.js  # 18 Mongoose models
│   │   └── services/        # logic.js (pure, tested), external.js (weather/Gemini), googleAuth.js (Google token jaanch)
│   ├── src/indiaLocations.json  # 36 rajya/UT, 769 jile (server validation)
│   └── tests/               # agrosetu + upgrade + google-auth + features (wazan/calendar/rajya-jila)
├── frontend/
│   └── src/
│       ├── App.jsx          # shell, nav, Hindi/English toggle, routes
│       ├── googleAuth.js    # Continue with Google button loader + Client ID
│       ├── indiaLocations.js # Rajya-jila data + purana naam search
│       ├── context/         # auth + language context
│       ├── components/      # shared UI
│       └── pages/           # Auth, Farm, AI, Finance, Tools (Wazan/Calendar/Rajya-Jila), Other pages
├── README.md
└── ARCHITECTURE.md
```

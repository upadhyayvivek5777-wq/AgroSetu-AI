# 🌱 AgroSetu AI — Intelligent Smart Farming, Crop Intelligence & Agricultural Marketplace Ecosystem

Connected ecosystem: **Farmer → Farm → Field → Soil → Crop → Weather → AI Analysis → Recommendations → Monitoring → Harvest → Mandi → Sale → Income → History**

Built for Vivek Upadhyay. Requirements baseline: Kisan Mandi Saathi AI SRS v1.0 (23 Dec 2026), implemented under the name **AgroSetu AI** everywhere.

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

Backend `backend/.env` (see `backend/.env.example`): `PORT`, `JWT_SECRET`, `MONGODB_URI` (optional), `GEMINI_API_KEY` + `GEMINI_MODEL=gemini-2.5-flash` (optional, backend only), `GOOGLE_CLIENT_ID` (optional), `CORS_ORIGIN`.
Frontend `frontend/.env` (see `frontend/.env.example`): `VITE_API_URL` (empty in dev; Vite proxies `/api` to localhost:5000).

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
| Register / login / logout / forgot+reset password | ✅ Implemented & tested (reset email is demo preview locally — no email provider) |
| Google OAuth | ⚙️ Backend server-side token verification implemented; needs `GOOGLE_CLIENT_ID` (returns honest 501 without it) |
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
| Admin dashboard, users, audit logs | ✅ Implemented & tested |
| MongoDB Atlas | ⚙️ Mongoose models ready; needs `MONGODB_URI` (not live-tested without Atlas) |
| Email/OTP verification, payments, sensors/IoT, satellite | ❌ Not implemented — needs providers/hardware |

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
- Forgot-password does not send real email locally; demo token preview is shown only outside production.
- Login page par Google button abhi band hai, neeche simple note hai: "Google login jald aayega / Google login coming soon". Email-password login pura chalta hai. (23 Dec 2026: pink technical box hataya, error message simple peele box me aata hai.)

## Tests (actually run)

```bash
cd backend && npm test     # 48/48 passed (node:test)
cd frontend && npm test    # 10/10 passed (vitest UI audit: duplicate IDs, routes, i18n keys, button types, camera UI, report/print, password UI, delete options, search/chart, no technical text in UI)
cd frontend && npm run build  # Vite build passed
```

Backend tests cover: health, login/register/duplicate, unauthenticated block, farm→field→crop chain, data isolation (403 for other farmer), soil validation, recommendations, AI demo labelling/no-dosage, chat context, weather failure handling (mocked) + success parsing, harvest partial sale, oversell prevention, gross/net finance, reset-token single use, mandi demo labelling, schemes, marketplace verified flag, admin role protection, Google 501 honesty, history timeline.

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
│   │   └── services/        # logic.js (pure, tested), external.js (weather/Gemini)
│   └── tests/               # agrosetu.test.js + upgrade.test.js (auth/forgot/delete/report/Gemini-mock/nutrient)
├── frontend/
│   └── src/
│       ├── App.jsx          # shell, nav, Hindi/English toggle, routes
│       ├── context/         # auth + language context
│       ├── components/      # shared UI
│       └── pages/           # Auth, Farm, AI, Finance, Other pages
├── README.md
└── ARCHITECTURE.md
```

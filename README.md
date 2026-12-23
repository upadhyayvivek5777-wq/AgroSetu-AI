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
| 🗺️ **Rajya-Jila** | 36 rajya/UT, 769 jile. Uttar Pradesh chuno to 75 jile, Karnataka chuno to uske jile. Purana naam Allahabad likho to Prayagraj milega. |
| 📸 **Photo Bimari Jaanch** | Camera/photo se jaanch + khad ki kami (N-Urea/P/K). Demo mode saaf likha, dawa ki exact matra kabhi nahi. |
| 🌦️ **Asli Mausam** | Open-Meteo live weather, jhootha mausam kabhi nahi — fail ho to saaf message. |
| 🛡️ **Oversell Rok** | Katai se zyada bikri code rok deta hai. Dusre kisan ka data koi nahi dekh sakta (403 test). |
| 🧪 **85 Test Pass** | Backend 66/66 + Frontend 19/19 + build pass. Har feature ka test hai. |

**Demo flow (2 minute me dikhayein):** Login (farmer@agrosetu.in / farmer123) → Dashboard "Aaj Ka Haal" → Wazan Hisaab me Example bharo → ₹27,815 dikhega → Fasal Calendar → Photo Jaanch → Report print.

**Screenshot description:** Dashboard par aaj ka haal, shortcut button, paisa chart, fasal calendar aur wazan summary ek saath dikhta hai. Login page saaf hai, koi technical text nahi. Har page Hindi/English dono me hai.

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

Backend `backend/.env` (see `backend/.env.example`): `PORT`, `JWT_SECRET`, `MONGODB_URI` (optional), `GEMINI_API_KEY` + `GEMINI_MODEL=gemini-2.5-flash` (optional, backend only), `GOOGLE_CLIENT_ID` (optional), `CORS_ORIGIN`.
Frontend `frontend/.env` (see `frontend/.env.example`): `VITE_API_URL` (empty in dev; Vite proxies `/api` to localhost:5000), `VITE_GOOGLE_CLIENT_ID` (optional, same Google Client ID as backend).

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
| Continue with Google | ⚙️ Frontend Google button + backend token verification implemented & mock-tested; live Google login needs Vivek's own Google Client ID in both `.env` files (steps below). Without it the button stays disabled with a simple note, backend returns honest 501, email-password login still works |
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
| Rajya-Jila dropdown (36 states/UTs, 769 districts, old-name search Allahabad→Prayagraj) | ✅ Register/profile/farm/mandi filter me; state-district pair server par validate hota hai; default Uttar Pradesh / Bhadohi |
| Dashboard Aaj Ka Haal + quick shortcuts | ✅ Today summary, calendar/wazan cards, one-tap shortcuts |
| Admin dashboard, users, audit logs | ✅ Implemented & tested |
| MongoDB Atlas | ⚙️ Mongoose models ready; needs `MONGODB_URI` (not live-tested without Atlas) |
| Email/OTP verification, payments, sensors/IoT, satellite | ❌ Not implemented — needs providers/hardware |

## Continue with Google Kaise Chalu Karein (Vivek ke liye exact steps)

Google login ke liye tumhari apni Google Client ID chahiye. Bina iske button band rahega aur email-password login chalega. Client ID secret nahi hoti, par client secret kisi ko chat me mat bhejna — is project ko secret chahiye bhi nahi.

1. Browser me kholo: https://console.cloud.google.com/apis/credentials
2. Upar apna project chuno, ya naya project banao (naam: AgroSetu AI).
3. **Create Credentials → OAuth client ID** dabao. Agar pehle consent screen mange, to External chuno, app naam AgroSetu AI aur apna email dal kar save kar do.
4. Application type me **Web application** chuno.
5. **Authorized JavaScript origins** me ye dalo: `http://localhost:5173`
   Jab website live ho, uska address bhi yahi add karna (jaise `https://tumhari-website.com`).
6. Create dabao. Jo **Client ID** mile, use copy karo.
7. Wahi ek Client ID dono jagah dalo:
   - `frontend/.env` me: `VITE_GOOGLE_CLIENT_ID=tumhari-client-id`
   - `backend/.env` me: `GOOGLE_CLIENT_ID=tumhari-client-id`
   (`.env` file na ho to `.env.example` ko copy karke `.env` banao.)
8. Dono terminal band karke fir chalao: backend me `npm start`, frontend me `npm run dev`. (Backend `backend/.env` ko apne aap padhta hai — `GOOGLE_CLIENT_ID`, `GEMINI_API_KEY` sab wahi se load hote hain, Windows par bhi. `.env` badlo to backend band karke fir chalana padega.)
9. Check: http://localhost:5000/api/health kholo — `googleOAuth: "configured"` dikhna chahiye.
10. Fir http://localhost:5173/login kholo — ab asli **Continue with Google** button dikhega. Google account chunte hi dashboard khul jayega.

Dhyan do: dono `.env` me ek hi Client ID honi chahiye. Alag-alag hogi to Google login confirm nahi hoga aur simple message aayega, email-password login fir bhi chalega.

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
- Continue with Google: code ready hai (frontend asli Google button, backend token jaanch), mock-test pass hai, par live Google login tabhi chalega jab Vivek apni Google Client ID dono `.env` me dalega (steps upar). Bina Client ID ke button band hai, neeche simple note hai: "Google login jald aayega / Google login coming soon". Email-password login pura chalta hai. (23 Dec 2026: pink technical box hataya, error message simple peele box me aata hai.)

## Tests (actually run)

```bash
cd backend && npm test     # 66/66 passed (node:test)
cd frontend && npm test    # 19/19 passed (vitest UI audit: duplicate IDs, routes, i18n keys, button types, camera UI, report/print, password UI, delete options, search/chart, no technical text in UI, Google button, forgot UI, wazan calc, state-district mapping, Allahabad→Prayagraj search, dashboard shortcuts, chhota register + profile baad me banner, 404 purana-backend warning)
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

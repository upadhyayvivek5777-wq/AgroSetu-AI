# 🌱 AgroSetu AI

### Naya: Khet Naap Hisaab — Khet Kitna Bada?
- Khet ki lambai aur chaudi (feet/meter) batao, acre, hectare aur bigha (andaz) me size milta hai.
- Ye chaukor khet ka DEMO/general andaz hai — bigha har ilake me alag hota hai, sarkari kaam ke liye lekhpal se pakka naap karayein.

### Paudha Hisaab — Kul Paudhe Kitne?
- Khet ka size (acre/hectare/bigha) aur doori (line se line, paudhe se paudha, cm me) batao, kul paudhe aur 5% extra ke saath hisaab milta hai.
- Ye doori par based DEMO/general andaz hai — medh/rasta nikalne par asal paudhe kam lagenge, sahi doori local expert se confirm karein.

### Beej Hisaab — Beej Kitna Lagega?
- Fasal aur khet ka size (acre/hectare/bigha) batao, beej kitna kg lagega simple hisaab milta hai.
- Ye aam rate par based DEMO/general andaz hai — packet label aur local expert se confirm karke hi kharidein.

### Aaj Paani Dein ya Nahi? (Sinchai Salah)
- Mitti ki nami aur baarish ka andaz dekh kar bada faisla — aaj paani dein, ruk jayein, ya pehle mitti check karein.
- Khet ki location ho to asli LIVE mausam, warna DEMO example saaf DEMO label ke saath. Manmani salah nahi.
- Paani ki exact matra nahi di jati. Sahi samay (subah/shaam) aur wajah simple Hindi/English me milti hai.

### Ek hi cheez, data save, AI se kuch bhi

- Dashboard par duplicate hisse hataye, har cheez ek hi jagah hai.
- Profile se **Mera saara data download** ek file me hota hai, password nahi aata.
- AI chat me sinchai, spray, bimari, mandi, yojana, beej, data kuch bhi poochh sakte hain — Roman Hindi aur Hindi (Devanagari, voice input) dono chalte hain, chat save rehti hai. Gemini jawab na de to DEMO jawab apne aap aa jata hai, chat atakta nahi.

## Kisan ke liye smart farming app — khet, fasal, mausam, AI jaanch, wazan hisaab aur bikri, sab ek jagah

**Version:** `2027-01-02.1` · **Tests:** Backend **110/110** + Frontend **56/56** pass · **Build:** pass
**Language:** Hindi / English (upar wale box se badlein) · **Made by:** Vivek Upadhyay

> **Ek line me:** AgroSetu AI kisan ko khet se lekar bikri tak madad karta hai —
> **Khet → Fasal → Mitti → Mausam → Photo Jaanch → Salah → Katai → Wazan Hisaab → Bikri → Munafa**

## 🧭 Menu: 4 bade hisse, kul 13 point

20-25 feature ki lambi list nahi hai. Upar menu 4 hisso me bata hai, dekhte hi samajh aata hai:

**🌾 Khet aur Fasal** — Khet jodo · Fasal jodo · Fasal Calendar (buwai se katai tak ke din)
**🌦️ Mausam aur AI** — Mitti aur Mausam (asli mausam, LIVE badge) · Spray Salah (aaj spray karein ya ruk jayein) · Paani Salah (aaj paani dein ya ruk jayein) · AI Jaanch aur Poochhein (photo bimari jaanch + kuch bhi poochhein)
**💰 Paisa aur Mandi** — Katai aur Bikri · Hisaab-Kitaab · Wazan Hisaab (15 bori = 1112.6 kg = ₹27,815) · Mandi Bhav (abhi DEMO label ke saath, asli LIVE ke liye data.gov.in API key)
**🏛️ Yojana aur Report** — Sarkari Yojana (kaun si milegi, kagaz kya lagein) · Report PDF (ek page A4, CSV nahi)

Har page ke neeche **Agla step** button hai, isliye flow bina dhundhe chalta hai:
Profile → Khet → Fasal → Mausam → Spray → AI → Kaam-Kaj → Katai-Bikri → Hisaab → Wazan → Mandi → Yojana → Report.

---

## ⭐ Khaas baatein (kyu ye project khaas hai)

| Feature | Kya karta hai |
|---|---|
| ⚖️ **Wazan Hisaab** | Bori-bori wazan likho, total kg / quintal / paisa turant. Asli example: 15 bori = **1112.6 kg = 11 quintal 12.6 kg = ₹27,815** (₹2,500/quintal par). Slip print bhi hoti hai. |
| 💧 **Aaj Paani Dein ya Nahi?** | Mitti ki nami aur baarish ka andaz dekh kar sinchai ka faisla — paani dein, ruk jayein ya mitti check karein, wajah aur sahi samay ke saath. Paani ki exact matra kabhi nahi batata. |
| 💨 **Aaj Spray Karein ya Nahi?** | Mausam dekh kar bada faisla — spray karein ya ruk jayein, wajah, sahi samay (subah/shaam) aur safety. Dawa ki exact matra kabhi nahi batata, label padhne ko bolta hai. |
| 🌡️ **Asli Mausam, bada tapman** | Khet ki location se Open-Meteo ka asli mausam — bada tapman °C, min/max, nami, baarish ka chance, hawa. Asli mausam par **🟢 LIVE** badge, demo par **DEMO** badge. Manmani tapman kabhi nahi. |
| 📸 **Photo Bimari Jaanch** | Camera ya photo se fasal ki jaanch + khad ki kami (N-Urea / P / K) ki salah. |
| 🌾 **Upaj Andaz Hisaab** | Khet size + per acre upaj andaz se kul quintal, kg aur paisa andaz. Sirf andaz hai, pakki upaj nahi — DEMO/andaz saaf likha hai. |
| 🧺 **Khad Bori Hisaab** | Khet size + per acre khad se kul kg, kitni bori kharidni hogi aur kharcha andaz. App dose nahi batata — dose mitti jaanch/expert se, DEMO/andaz saaf likha hai. |
| 👷 **Mazdoor Hisaab** | Mazdoor × din × roz ki mazdoori se kul kharcha, khana/auzaar kharcha alag se jod sakte hain. Asli mazdoori jagah par alag hoti hai — DEMO/andaz saaf likha hai. |
| 🏪 **Bhandaran Hisaab** | Quintal × mahine × per quintal mahina kiraya se godown/cold-storage kul kharcha, loading kharcha alag se jod sakte hain. Asli kiraya godown par alag hota hai — DEMO/andaz saaf likha hai, LIVE kiraya nahi hai. |
| 🚜 **Dhulai Hisaab** | Chakkar × per chakkar kiraya se fasal mandi/godown le jaane ka kul kharcha aur per quintal kharcha, loading kharcha alag se jod sakte hain. Asli kiraya doori/gaadi par alag hota hai — DEMO/andaz saaf likha hai, LIVE kiraya nahi hai. |
| 📅 **Fasal Calendar** | Buwai ki date se fasal ke din, stage aur katai tak bache din apne aap. |
| 🗺️ **Rajya–Jila dropdown** | 36 rajya/UT aur 769 jile. Rajya chuno, fir jila dropdown se chuno — type karne ki galti nahi hoti. |
| 🏛️ **Sarkari Yojana** | 6 yojana — kaun apply kar sakta hai, kaise karein, kaun se kagaz lagein, sarkari website ka link. App guarantee nahi deta, aakhri faisla sarkar ka hai. |
| 🛡️ **Galti rok** | Katai se zyada bikri code rok deta hai. Dusre kisan ka data koi nahi dekh sakta. |
| ▶️ **Demo Mode** | Dashboard par bada **Demo Chalao** button — 2 minute me pura project guided flow me dikhta hai, asli data nahi badalta. |

---

## ▶️ 2 minute me demo kaise dikhayein

1. Login karo: **farmer@agrosetu.in / farmer123**
2. Dashboard par bada peela **▶️ Demo Chalao** button dabao.
3. Har step par bolne wali simple Hindi/English line screen par aati hai — padh kar bolo, **Agla step** dabao.
4. Flow: **Mausam → Photo Jaanch → Spray salah → Wazan Hisaab (1112.6 kg = ₹27,815) → Sarkari Yojana → Summary**
5. Demo data par **DEMO** saaf likha hai. Asli data save, badla ya delete nahi hota.

### Screen par kya dikhta hai (screenshot shabdo me)

- **Login page:** saaf-saaf, koi technical text nahi. Email-password aur **Continue with Google** dono.
- **Dashboard:** bada Hindi swagat, **Aaj Ka Haal** card, bada mausam card (tapman, nami, baarish, hawa), aur 5 bade button — **Photo Jaanch, Wazan Hisaab, Fasal Calendar, Sarkari Yojana, Aaj Spray Karein ya Nahi?**
- **Har page:** Hindi/English dono, bade akshar, bade button — kisan ko pareshani nahi.

---

## 🚀 Kaise chalaye (apne computer par)

Pehle ye chahiye: **Node.js** (nodejs.org se). MongoDB, Google ya Gemini key **zaroori nahi** — bina inke bhi app chalta hai.

### Step 1 — Code lao

```bash
git clone https://github.com/upadhyayvivek5777-wq/AgroSetu-AI.git
cd AgroSetu-AI
```

### Sabse aasan tareeka (Windows) — ek double-click

`AgroSetu-AI` folder kholo aur **`START-AgroSetu.bat`** par double-click karo.
Backend aur frontend dono apne aap khulenge aur browser me app khul jayega. Purani AgroSetu window khuli ho to START file use khud band karke nayi chalayegi — aapko kuchh band karne ki zaroorat nahi.
Dono kaali window **band mat karna** — band ki to login par "Backend band hai" aayega.

### Step 2 — Backend chalao (Terminal 1)

```bash
cd backend
npm install
npm start
```

Sahi chala to terminal me ye line dikhegi:

```
✅ AgroSetu AI NEW backend chal raha hai
   Version: 2027-01-02.1 | apiVersion: 31
```

Backend address: `http://localhost:5000` · Check: `http://localhost:5000/api/health`

### Step 3 — Frontend chalao (Terminal 2, naya terminal kholo)

```bash
cd frontend
npm install
npm run dev
```

Browser me kholo: **http://localhost:5173**

> **Dhyan dein:** Backend wala terminal band karne se backend ruk jata hai. Dono terminal chalte rehne chahiye.
> Windows par folder ka naam sirf **`AgroSetu-AI`** rakhein, ek hi folder use karein.

### Naya version lane ke liye

```bash
cd AgroSetu-AI
git pull origin main
```

Fir backend aur frontend dono restart karo, aur backend log me naya **Version** dekho.

---

## 🔑 Demo login

| Role | Email | Password |
|---|---|---|
| Kisan (Farmer) | farmer@agrosetu.in | farmer123 |
| Admin | admin@agrosetu.in | admin123 |
| Expert | expert@agrosetu.in | expert123 |

Demo data par UI me **DEMO** saaf likha aata hai.

---

## 🧪 Test — sach me chalaye gaye

```bash
cd backend && npm test        # 82/82 pass
cd frontend && npm test       # 37/37 pass
cd frontend && npm run build  # build pass
```

Test me ye sab check hota hai: login/register, dusre kisan ka data block (403), katai se zyada bikri rok,
wazan hisaab ka 1112.6 kg wala example, rajya-jila sahi jodi, spray ka faisla, language box,
location button, delete account ki suraksha, aur har page par saaf Hindi/English label.

---

## ✅ Quality check (har release se pehle)

1. Backend test — login, ownership (dusre ka data block), oversell rok, wazan, spray, mandi DEMO/LIVE label.
2. Frontend test — menu flow order, Hindi/English label, language box, PDF-only report, koi duplicate element nahi.
3. Build pass + live check — backend health, demo login, register, dashboard, mandi, ek page A4 PDF download.
4. Sach wala label — DEMO data par DEMO, asli mausam par hi LIVE. Jhootha live kabhi nahi.

---

## 🛠️ Tech stack

- **Frontend:** React + Vite + Tailwind CSS + React Router
- **Backend:** Node.js + Express, JWT login, password hash (bcrypt)
- **Database:** MongoDB (Mongoose, 20 models) — `MONGODB_URI` ho to; warna in-memory mode
- **Mausam:** Open-Meteo (asli, free, key nahi chahiye)
- **AI:** Google Gemini (`@google/genai`), sirf backend me; key na ho to saaf-labelled demo mode
- **Google login:** Continue with Google, public Client ID code me default — fresh clone bina `.env` ke chalta hai

Detail ke liye dekhein: [ARCHITECTURE.md](ARCHITECTURE.md)

---

## ⚙️ Optional setting (`.env`) — zaroori nahi

App bina `.env` ke chalta hai. Ye sirf tab chahiye jab asli database ya asli AI lagana ho.
Key hamesha **sirf backend** me rakhein, frontend me kabhi nahi, aur chat me kisi ko na bhejein.

`backend/.env` (example: `backend/.env.example`):

```
PORT=5000
MONGODB_URI=        # khali chhodo to in-memory mode
GEMINI_API_KEY=     # khali chhodo to AI demo mode (DEMO likha aayega)
GEMINI_MODEL=gemini-2.5-flash
```

Google login ke liye koi `.env` step nahi hai. Google console me authorised origin
`http://localhost:5173` hona chahiye.

---

## ⚠️ Sach baat — honest limits

- **Mandi bhav abhi DEMO hai.** Jila dalne par us jile ka gehu/dhan/chawal aadi ka bhav dikhta hai, lekin asli Agmarknet (data.gov.in) API ke liye free API key chahiye. Key backend/.env me `DATA_GOV_IN_API_KEY` me dalte hi asli LIVE sarkari bhav aayega aur upar 🟢 LIVE likha dikhega. Bina key bhav par 🟡 DEMO saaf likha hai, asli bikri ka faisla is par mat lo.
- **AI jaanch:** Gemini key na ho to rule-based **demo mode** chalta hai, DEMO likha aata hai. Ye asli doctor ki jaanch nahi hai, aur dawa ki exact matra kabhi nahi batata.
- **Database:** `MONGODB_URI` na ho to data computer ki memory me rehta hai aur backend restart par reset ho jata hai.
- **Forgot password:** asli email nahi jata; demo code screen par dikhta hai (sirf local/demo ke liye).
- **Sarkari Yojana:** app sirf jaankari deta hai, application submit nahi karta aur labh ki guarantee nahi deta.
- **Payment, sensor/IoT, satellite:** abhi nahi hai.

---

## 📁 Folder structure

```
AgroSetu-AI/
├── backend/
│   ├── src/
│   │   ├── server.js        # backend start + version log
│   │   ├── app.js           # saare API routes
│   │   ├── db.js            # MongoDB / in-memory data layer
│   │   ├── seed.js          # demo data + demo login
│   │   ├── models/          # 20 Mongoose models
│   │   └── services/        # hisaab, mausam, AI, Google login jaanch
│   └── tests/               # 80 backend test
├── frontend/
│   └── src/
│       ├── App.jsx          # shell, menu, Hindi/English, routes
│       ├── pages/           # Dashboard, Khet, Fasal, Photo Jaanch, Wazan, Demo, Report
│       ├── components/      # shared UI
│       └── context/         # login + language
├── README.md
└── ARCHITECTURE.md
```

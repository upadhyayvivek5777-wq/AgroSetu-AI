# AgroSetu AI — System Architecture (Phase 1 deliverable, implemented)

## 1. System Architecture
```mermaid
flowchart LR
  F[Farmer / Expert / Admin<br/>React+Vite+Tailwind, Hindi/English] -->|HTTPS JSON + JWT| API[Express API<br/>auth, ownership, validation]
  API --> DB[(MongoDB Atlas via Mongoose<br/>or in-memory fallback)]
  API --> W[Open-Meteo Weather API<br/>genuine, no key]
  API --> G[Gemini API backend-only<br/>optional GEMINI_API_KEY]
  API --> GO[Google tokeninfo<br/>public default Client ID, env override]
```

## 2. Master Workflow
```mermaid
flowchart TD
  A[Register/Login/Google] --> B[Farmer Profile]
  B --> C[Farm + GPS] --> D[Fields] --> E[Crop Cycle]
  E --> F[Soil Reading] & G[Weather] & H[Crop Photo]
  F & G & H --> I[AI Analysis + Recommendations]
  I --> J[Accept / Dismiss / Complete]
  J --> K[Activities + Expenses + Monitoring loop]
  K --> L[Harvest partial] --> M[Mandi demo search / Sale record]
  M --> N[Finance: gross, expenses, net] --> O[History Timeline]
```

## 3. Module Interaction
- Auth issues JWT; every protected route verifies token + record ownership (`ownerId === user.id`, admin exception).
- Farm owns Fields; Field owns CropCycles; Crop owns Soil/Activities/Advisories/Diagnoses/Harvests; Harvest owns Sales.
- Recommendations read latest Soil + Weather + Crop stage; notifications dedupe by key.
- Finance aggregates Sales + Expenses + Activity costs; oversell check runs in sale creation code.

## 4. Data Flow
Capture → validate (ranges/units/ownership) → store with source+timestamp → analyse (rules or Gemini) → display with source/freshness/demo label → farmer action → history/audit.

## 5. Database Relationship Plan (ER)
```mermaid
erDiagram
  User ||--|| FarmerProfile : has
  User ||--o{ Farm : owns
  Farm ||--o{ Field : contains
  Field ||--o{ CropCycle : grows
  CropCycle ||--o{ SoilReading : measured
  CropCycle ||--o{ CropImage : photographed
  CropImage ||--o{ AIDiagnosis : analysed
  CropCycle ||--o{ Advisory : advised
  CropCycle ||--o{ FarmActivity : logged
  CropCycle ||--o{ Expense : costs
  CropCycle ||--o{ Harvest : harvested
  Harvest ||--o{ SaleTransaction : sold
  User ||--o{ WeatherRecord : fetched
  User ||--o{ Notification : notified
  User ||--o{ MarketplaceListing : lists
  User ||--o{ AuditLog : acts
  Mandi ||--o{ SaleTransaction : "reference only (demo prices)"
```
20 collections: User, FarmerProfile, Farm, Field, CropCycle, SoilReading, WeatherRecord, CropImage, AIDiagnosis, Advisory, FarmActivity, Notification, Harvest, SaleTransaction, Expense, Mandi, MarketplaceListing, AuditLog, ChatMessage, WeightRecord (Wazan Hisaab). Rajya-jila data: `backend/src/indiaLocations.json` (36 states/UTs, 769 districts) server validation ke liye, wahi data frontend me search ke liye.

## 6. Backend Service Architecture
`app.js` routes → `db.js` data layer (Mongoose or memory) → `services/logic.js` pure business rules (finance, soil validation, recommendations, demo AI) → `services/external.js` (Open-Meteo, Gemini). Pure logic is unit-tested without network.

## 7. AI Processing Architecture
Crop context (crop, stage, soil, weather, observation, photo) → if `GEMINI_API_KEY`: Gemini multimodal via `@google/genai` with safety prompt (no guaranteed diagnosis, no chemical dosage) → else labelled rule-based demo analysis with uncertainty → saved as AIDiagnosis → expert can review. Chat follows the same mode switch.

## 8. API Integration Plan
| Integration | Status | Needs |
|---|---|---|
| Open-Meteo weather | Live, verified | Nothing (free, no key) |
| Gemini AI | Code ready, demo fallback | `GEMINI_API_KEY` |
| Google OAuth | Server verification ready, public default Client ID code me | optional `GOOGLE_CLIENT_ID` override |
| MongoDB Atlas | Models ready, memory fallback | `MONGODB_URI` |
| Mandi live prices | NOT connected, demo labelled | Authorised data provider |
| Email/OTP, payments, IoT, satellite | Not implemented | Providers/hardware |

## 9. Security Architecture
bcryptjs password hashing, JWT expiry, role-based access, ownership check on every record operation, login/reset rate limiting, hashed single-use reset tokens, image size limit, API keys backend-only, audit logs for create/update/delete/auth events, safe generic auth errors, demo data labelled, no fabricated live data.

## 10. Development Roadmap (phases completed in this build)
Phase 1 architecture ✅ · 2 DB/ER ✅ · 3 structure/config ✅ · 4 auth ✅ · 5 profile/farm ✅ · 6 field/crop ✅ · 7 soil/weather ✅ · 8 AI ✅ (demo/live switch) · 9 recommendations/monitoring ✅ · 10 activities ✅ · 11 harvest/mandi ✅ (demo mandi) · 12 marketplace ✅ · 13 govt schemes ✅ · 14 finance ✅ · 15 frontend ✅ · 16 testing ✅ · 17 Wazan Hisaab + Fasal Calendar + Rajya-Jila (36 states/769 districts) + dashboard polish ✅ (backend 73/73, frontend 22/22, build pass, live flow verified 23 Dec 2026). Deployment: set env vars, `npm run build` frontend, serve backend with Atlas + Gemini + Google keys.


## Upgrade (23 Dec 2026 evening)
- Auth: password rules (min 6, letters+numbers), confirm password, strength meter, logout token revocation (in-memory set), account delete cascade.
- Delete cascade: Farm→Fields→Crops→dependents (soil/activities/expenses/harvests/sales/advisories/diagnoses/images/chat); Harvest→Sales; ownership 403 for other farmers (admin exception).
- ChatMessage collection added for chat history + per-message delete + clear-all.
- Report: `/api/reports/finance` and `/api/reports/crop/:cropId` reuse the same `financeData()` as dashboard; `?format=csv` downloads CSV; frontend print CSS prints only `.print-area`.
- Camera: browser `getUserMedia` only after explicit button + permission; capture to canvas → JPEG data URL; upload also supported; analysis stores thumbnail + source (camera/upload).
- Nutrient kami: `nutrientDeficiency(soil)` indicative thresholds for N (urea), P, K, pH, moisture with units; general guidance only, no exact dosage.
- Gemini: `@google/genai`, backend `.env` only, model `gemini-2.5-flash`; injectable client factory for mock tests; failure → labelled demo fallback.

// Static reference data. Mandi prices are DEMO ONLY — live mandi feed is not
// connected and real prices are never fabricated. Schemes link to official
// portals; eligibility is never guaranteed.
const demoMandis = [
  { name: 'Bhadohi Mandi (DEMO)', district: 'Bhadohi', state: 'Uttar Pradesh', crop: 'Wheat', price: 2275, priceUnit: '₹/quintal', priceDate: '2026-12-20', isDemo: true, source: 'DEMO data — not live market price' },
  { name: 'Varanasi Mandi (DEMO)', district: 'Varanasi', state: 'Uttar Pradesh', crop: 'Wheat', price: 2310, priceUnit: '₹/quintal', priceDate: '2026-12-20', isDemo: true, source: 'DEMO data — not live market price' },
  { name: 'Lucknow Mandi (DEMO)', district: 'Lucknow', state: 'Uttar Pradesh', crop: 'Paddy', price: 2203, priceUnit: '₹/quintal', priceDate: '2026-12-20', isDemo: true, source: 'DEMO data — not live market price' },
  { name: 'Bhadohi Mandi (DEMO)', district: 'Bhadohi', state: 'Uttar Pradesh', crop: 'Mustard', price: 5650, priceUnit: '₹/quintal', priceDate: '2026-12-20', isDemo: true, source: 'DEMO data — not live market price' },
];
const demoListings = [
  { title: 'Wheat seed (certified) — DEMO listing', category: 'Seeds', price: 4200, unit: '₹/quintal', seller: 'Demo Seed Store', verifiedSeller: true, description: 'Demo marketplace listing. No payment is processed in AgroSetu AI.', isDemo: true },
  { title: 'Drip irrigation kit — DEMO listing', category: 'Irrigation', price: 18500, unit: '₹/acre kit', seller: 'Demo Agro Equipments', verifiedSeller: false, description: 'Unverified demo seller. Verify seller yourself before any deal outside the app.', isDemo: true },
  { title: 'Tractor rental service — DEMO listing', category: 'Services', price: 900, unit: '₹/hour', seller: 'Demo Farmer Service', verifiedSeller: false, description: 'Demo service listing. No booking/payment inside AgroSetu AI.', isDemo: true },
];
const schemes = [
  { name: 'PM-KISAN Samman Nidhi', summary: 'Income support to eligible landholding farmer families, paid by DBT in instalments as per official rules.', officialLink: 'https://pmkisan.gov.in/', source: 'pmkisan.gov.in (official)', lastUpdatedNote: 'Check official portal for current rules and status.', documents: ['Aadhaar', 'Bank account', 'Land records'] },
  { name: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)', summary: 'Crop insurance against notified crop losses, enrolment through banks/CSC/portal as per season notification.', officialLink: 'https://pmfby.gov.in/', source: 'pmfby.gov.in (official)', lastUpdatedNote: 'Season dates and notified crops change — verify on official portal.', documents: ['Aadhaar', 'Bank passbook', 'Land / sowing proof'] },
  { name: 'Soil Health Card Scheme', summary: 'Soil testing and nutrient recommendation card for farm holdings.', officialLink: 'https://soilhealth.dac.gov.in/', source: 'soilhealth.dac.gov.in (official)', lastUpdatedNote: 'Verify nearest soil testing lab on official portal.', documents: ['Aadhaar', 'Land details'] },
  { name: 'Kisan Credit Card (KCC)', summary: 'Short-term credit for crop and allied activities through banks, subject to bank appraisal.', officialLink: 'https://www.myscheme.gov.in/', source: 'myscheme.gov.in (official)', lastUpdatedNote: 'Eligibility and limit are decided by the bank, not by this app.', documents: ['Aadhaar', 'PAN', 'Land records', 'Bank account'] },
  { name: 'PM Kusum / Agriculture Infrastructure schemes', summary: 'Solar pumps and agri-infrastructure support under various components; state-wise implementation.', officialLink: 'https://mnre.gov.in/', source: 'mnre.gov.in (official)', lastUpdatedNote: 'Check state portal for current application window.', documents: ['Aadhaar', 'Land records', 'Bank account'] },
];
module.exports = { demoMandis, demoListings, schemes };

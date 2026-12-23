const bcrypt = require('bcryptjs');
const db = require('./db');
const { demoMandis, demoListings } = require('./data');
// Demo seed — clearly labelled demo data. Demo logins are in README.
async function seed() {
  if ((await db.find('User')).length) return;
  const mk = async (name, email, pass, role) => db.insert('User', { name, email, passwordHash: await bcrypt.hash(pass, 10), role, emailVerified: true, isDemo: true });
  const farmer = await mk('Demo Farmer (Ramesh Kumar)', 'farmer@agrosetu.in', 'farmer123', 'farmer');
  await mk('Demo Admin', 'admin@agrosetu.in', 'admin123', 'admin');
  await mk('Demo Expert', 'expert@agrosetu.in', 'expert123', 'expert');
  await db.insert('FarmerProfile', { userId: farmer.id, fullName: 'Ramesh Kumar (Demo)', mobile: '9999999999', village: 'Giriya', district: 'Bhadohi', state: 'Uttar Pradesh', language: 'hi', farmLocation: 'Giriya, Bhadohi (demo)' });
  const farm = await db.insert('Farm', { ownerId: farmer.id, name: 'Demo Farm — Giriya', location: 'Giriya, Bhadohi, UP (demo)', latitude: 25.39, longitude: 82.57, area: 2, areaUnit: 'acre', isDemo: true });
  const field = await db.insert('Field', { ownerId: farmer.id, farmId: farm.id, name: 'North Field (Demo)', area: 1, areaUnit: 'acre', soilType: 'Loamy (domat)', isDemo: true });
  const crop = await db.insert('CropCycle', { ownerId: farmer.id, farmId: farm.id, fieldId: field.id, cropName: 'Wheat', variety: 'HD-2967 (demo)', seedInfo: 'Certified seed (demo)', season: 'Rabi', sowingDate: '2026-11-15', expectedHarvestDate: '2027-04-10', stage: 'vegetative', status: 'active', isDemo: true });
  await db.insert('SoilReading', { ownerId: farmer.id, fieldId: field.id, cropId: crop.id, ph: 7.1, moisture: 32, nitrogen: 180, phosphorus: 22, potassium: 210, temperature: 21, soilType: 'Loamy', source: 'Manual entry (demo)', recordedAt: new Date().toISOString(), isDemo: true });
  await db.insert('FarmActivity', { ownerId: farmer.id, cropId: crop.id, fieldId: field.id, type: 'irrigation', date: '2026-12-10', quantity: 1, unit: 'irrigation', notes: 'First irrigation (demo)', cost: 800, isDemo: true });
  await db.insert('Expense', { ownerId: farmer.id, cropId: crop.id, category: 'seed', amount: 3500, date: '2026-11-15', notes: 'Seed cost (demo)', isDemo: true });
  const harvest = await db.insert('Harvest', { ownerId: farmer.id, cropId: crop.id, fieldId: field.id, cropName: 'Wheat (previous demo harvest)', date: '2026-04-08', quantity: 20, unit: 'quintal', quality: 'Good', grade: 'A', isDemo: true });
  await db.insert('SaleTransaction', { ownerId: farmer.id, harvestId: harvest.id, cropId: crop.id, buyer: 'Demo Mandi Buyer', date: '2026-04-12', quantity: 12, unit: 'quintal', rate: 2300, gross: 27600, deductions: 600, transportCost: 1000, isDemo: true });
  await db.insert('Notification', { userId: farmer.id, type: 'welcome', title: 'Welcome to AgroSetu AI (Demo)', message: 'Demo data is loaded. Add your own farm to start real records.', read: false, dedupeKey: 'welcome' });
  for (const m of demoMandis) await db.insert('Mandi', m);
  for (const l of demoListings) await db.insert('MarketplaceListing', { ...l, ownerId: farmer.id });
}
module.exports = { seed };

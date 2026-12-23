const mongoose = require('mongoose');
// All 18 collections from the master prompt + ChatMessage (upgrade: chat history/delete). strict:false keeps the app
// forward-compatible while named fields document the intended shape.
const def = (fields) => new mongoose.Schema(fields, { timestamps: true, strict: false });
const S = mongoose.Schema.Types;
const schemas = {
  User: def({ name: String, email: { type: String, unique: true, index: true }, passwordHash: String, role: { type: String, enum: ['farmer','expert','admin'], default: 'farmer' }, googleId: String, emailVerified: Boolean, resetTokenHash: String, resetExpires: Date }),
  FarmerProfile: def({ userId: { type: S.ObjectId, ref: 'User', index: true }, fullName: String, mobile: String, village: String, district: String, state: String, language: { type: String, default: 'hi' }, farmLocation: String }),
  Farm: def({ ownerId: { type: S.ObjectId, ref: 'User', index: true }, name: String, location: String, village: String, district: String, state: String, latitude: Number, longitude: Number, area: Number, areaUnit: String }),
  Field: def({ ownerId: { type: S.ObjectId, ref: 'User', index: true }, farmId: { type: S.ObjectId, ref: 'Farm', index: true }, name: String, area: Number, areaUnit: String, soilType: String, boundary: String }),
  CropCycle: def({ ownerId: { type: S.ObjectId, ref: 'User', index: true }, farmId: { type: S.ObjectId, ref: 'Farm' }, fieldId: { type: S.ObjectId, ref: 'Field', index: true }, cropName: String, variety: String, seedInfo: String, season: String, sowingDate: Date, expectedHarvestDate: Date, stage: String, status: String }),
  SoilReading: def({ ownerId: { type: S.ObjectId, ref: 'User', index: true }, fieldId: { type: S.ObjectId, ref: 'Field' }, cropId: { type: S.ObjectId, ref: 'CropCycle' }, ph: Number, moisture: Number, nitrogen: Number, phosphorus: Number, potassium: Number, temperature: Number, soilType: String, source: String, recordedAt: Date }),
  WeatherRecord: def({ ownerId: { type: S.ObjectId, ref: 'User', index: true }, farmId: { type: S.ObjectId, ref: 'Farm' }, latitude: Number, longitude: Number, temperature: Number, rainfall: Number, humidity: Number, windSpeed: Number, forecast: S.Mixed, source: String, fetchedAt: Date }),
  CropImage: def({ ownerId: { type: S.ObjectId, ref: 'User', index: true }, cropId: { type: S.ObjectId, ref: 'CropCycle' }, fieldId: { type: S.ObjectId, ref: 'Field' }, fileName: String, imageDataUrl: String, observation: String }),
  AIDiagnosis: def({ ownerId: { type: S.ObjectId, ref: 'User', index: true }, cropId: { type: S.ObjectId, ref: 'CropCycle' }, imageId: { type: S.ObjectId, ref: 'CropImage' }, mode: String, result: S.Mixed, reviewedBy: String }),
  Advisory: def({ ownerId: { type: S.ObjectId, ref: 'User', index: true }, cropId: { type: S.ObjectId, ref: 'CropCycle', index: true }, category: String, title: String, explanation: String, reason: String, priority: String, status: String }),
  FarmActivity: def({ ownerId: { type: S.ObjectId, ref: 'User', index: true }, cropId: { type: S.ObjectId, ref: 'CropCycle', index: true }, fieldId: { type: S.ObjectId, ref: 'Field' }, type: String, date: Date, quantity: Number, unit: String, notes: String, cost: Number }),
  Notification: def({ userId: { type: S.ObjectId, ref: 'User', index: true }, type: String, title: String, message: String, read: Boolean, dedupeKey: String }),
  Harvest: def({ ownerId: { type: S.ObjectId, ref: 'User', index: true }, cropId: { type: S.ObjectId, ref: 'CropCycle', index: true }, fieldId: { type: S.ObjectId, ref: 'Field' }, cropName: String, date: Date, quantity: Number, unit: String, quality: String, grade: String }),
  SaleTransaction: def({ ownerId: { type: S.ObjectId, ref: 'User', index: true }, harvestId: { type: S.ObjectId, ref: 'Harvest', index: true }, cropId: { type: S.ObjectId, ref: 'CropCycle' }, buyer: String, date: Date, quantity: Number, unit: String, rate: Number, gross: Number, deductions: Number, transportCost: Number }),
  Expense: def({ ownerId: { type: S.ObjectId, ref: 'User', index: true }, cropId: { type: S.ObjectId, ref: 'CropCycle', index: true }, category: String, amount: Number, date: Date, notes: String }),
  Mandi: def({ name: String, district: String, state: String, crop: String, price: Number, priceUnit: String, priceDate: Date, isDemo: Boolean, source: String }),
  MarketplaceListing: def({ ownerId: { type: S.ObjectId, ref: 'User', index: true }, title: String, category: String, price: Number, unit: String, seller: String, verifiedSeller: Boolean, description: String, isDemo: Boolean }),
  ChatMessage: def({ ownerId: { type: S.ObjectId, ref: 'User', index: true }, cropId: { type: S.ObjectId, ref: 'CropCycle' }, from: String, text: String, mode: String }),
  WeightRecord: def({ ownerId: { type: S.ObjectId, ref: 'User', index: true }, cropId: { type: S.ObjectId, ref: 'CropCycle' }, cropName: String, buyer: String, date: Date, weights: [Number], bagCount: Number, totalKg: Number, totalQuintal: Number, ratePerQuintal: Number, totalMoney: Number, notes: String }),
  AuditLog: def({ actorId: { type: S.ObjectId, ref: 'User', index: true }, action: String, entity: String, entityId: String, summary: String }),
};
const models = {};
for (const [name, schema] of Object.entries(schemas)) models[name] = mongoose.models[name] || mongoose.model(name, schema);
module.exports = { models, collectionNames: Object.keys(schemas) };

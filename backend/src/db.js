const mongoose = require('mongoose');
const crypto = require('crypto');
const { models, collectionNames } = require('./models');
const dotenv =require("dotenv")
dotenv.config()
// Data layer: MongoDB Atlas via Mongoose when MONGODB_URI is set,
// otherwise an in-memory store so the app runs locally with no keys.
// In-memory data resets on restart (documented honestly in README).
let mode = 'memory';
const mem = {}; collectionNames.forEach(n => { mem[n] = []; });
async function connectDb() {
  console.log("we will connect")
  if (process.env.MONGODB_URI) {
    await mongoose.connect(process.env.MONGODB_URI);
    mode = 'mongodb';
    console.log("db connected")
  }
  else{
    console.log("no uri")
  }
  return mode;
}
const dbMode = () => mode;
const newId = () => crypto.randomBytes(12).toString('hex');
const plain = (d) => { if (!d) return null; const o = d.toObject ? d.toObject() : { ...d }; o.id = String(o._id || o.id); delete o._id; delete o.__v; return o; };
async function insert(name, data) {
  const doc = { ...data, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  if (mode === 'mongodb') return plain(await models[name].create(doc));
  doc.id = newId(); mem[name].push(doc); return { ...doc };
}
async function find(name, filter = {}) {
  if (mode === 'mongodb') return (await models[name].find(filter).sort({ createdAt: -1 }).lean()).map(plain);
  return mem[name].filter(d => Object.entries(filter).every(([k, v]) => String(d[k]) === String(v))).map(d => ({ ...d })).reverse();
}
async function findOne(name, filter = {}) { const r = await find(name, filter); return r[0] || null; }
async function getById(name, id) {
  if (!id) return null;
  if (mode === 'mongodb') { try { return plain(await models[name].findById(id)); } catch { return null; } }
  const d = mem[name].find(x => x.id === String(id)); return d ? { ...d } : null;
}
async function update(name, id, patch) {
  const p = { ...patch, updatedAt: new Date().toISOString() };
  if (mode === 'mongodb') return plain(await models[name].findByIdAndUpdate(id, p, { new: true }));
  const d = mem[name].find(x => x.id === String(id)); if (!d) return null; Object.assign(d, p); return { ...d };
}
async function remove(name, id) {
  if (mode === 'mongodb') return !!(await models[name].findByIdAndDelete(id));
  const i = mem[name].findIndex(x => x.id === String(id)); if (i < 0) return false; mem[name].splice(i, 1); return true;
}
function resetMemory() { collectionNames.forEach(n => { mem[n] = []; }); }
module.exports = { connectDb, dbMode, insert, find, findOne, getById, update, remove, resetMemory };

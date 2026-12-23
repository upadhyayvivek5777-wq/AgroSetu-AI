// Tiny .env loader (no extra dependency, works on Windows/macOS/Linux).
// Loads backend/.env no matter which folder the server is started from.
// Values already set in the real environment always win (never overridden).
const fs = require('fs');
const path = require('path');

function parseEnv(text) {
  const out = {};
  for (const rawLine of String(text || '').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    let key = line.slice(0, eq).trim();
    if (key.startsWith('export ')) key = key.slice(7).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
        (value.startsWith("'") && value.endsWith("'") && value.length >= 2)) {
      value = value.slice(1, -1);
      if (rawLine.includes('"')) value = value.replace(/\\n/g, '\n').replace(/\\r/g, '\r');
    } else {
      // Unquoted value: drop trailing comment like  KEY=value # note
      const hash = value.indexOf(' #');
      if (hash !== -1) value = value.slice(0, hash).trim();
    }
    out[key] = value;
  }
  return out;
}

function loadEnv(envPath = path.join(__dirname, '..', '.env'), target = process.env) {
  let text;
  try { text = fs.readFileSync(envPath, 'utf8'); } catch { return { loaded: false, keys: [] }; }
  const parsed = parseEnv(text);
  const keys = [];
  for (const [key, value] of Object.entries(parsed)) {
    if (target[key] === undefined) { target[key] = value; keys.push(key); }
  }
  return { loaded: true, keys };
}

module.exports = { loadEnv, parseEnv };

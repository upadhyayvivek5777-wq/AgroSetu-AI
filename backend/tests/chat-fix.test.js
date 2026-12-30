const { test, before, after } = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');
const db = require('../src/db');
const { seed } = require('../src/seed');
const logic = require('../src/services/logic');
const ext = require('../src/services/external');
let server, base, token;
async function call(method, path, body, tok) {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, json: await r.json().catch(() => ({})) };
}
before(async () => {
  delete process.env.GEMINI_API_KEY;
  db.resetMemory(); await seed(); server = app.listen(0); base = `http://127.0.0.1:${server.address().port}`;
  const reg = await call('POST', '/api/auth/register', { name: 'Chat Farmer', email: 'chat-' + Date.now() + '@test.in', password: 'test1234' });
  token = reg.json.token;
});
after(() => { ext.setGeminiClientFactoryForTest(null); delete process.env.GEMINI_API_KEY; delete process.env.GEMINI_TIMEOUT_MS; server.close(); });

test('AI chat Hindi (Devanagari) sawal samjhe — voice input wala case', async () => {
  const cases = [
    ['मेरी फसल में पानी कब दूं?', /Sinchai/],
    ['गेहूं की पत्ती पीली हो रही है', /photo jaanch/],
    ['खाद कब डालूं?', /Khad/],
    ['मंडी भाव कैसे पता चलेगा?', /Mandi/],
    ['कौन सी योजना है?', /Yojana/],
    ['बारिश कब होगी?', /LIVE mausam/],
  ];
  for (const [q, want] of cases) {
    const r = await call('POST', '/api/ai/chat', { message: q }, token);
    assert.equal(r.status, 200, q);
    assert.match(r.json.answer, want, q);
    assert.equal(r.json.isDemo, true);
  }
  assert.match(logic.demoChat('नमस्ते', {}).answer, /Namaste/);
});

test('placeholder Gemini key par DEMO mode, chat atke nahi', async () => {
  process.env.GEMINI_API_KEY = 'your-gemini-key-here';
  try {
    assert.equal(ext.aiMode(), 'demo');
    const r = await call('POST', '/api/ai/chat', { message: 'sinchai kab karu?' }, token);
    assert.equal(r.status, 200); assert.equal(r.json.isDemo, true); assert.match(r.json.answer, /Sinchai/);
  } finally { delete process.env.GEMINI_API_KEY; }
});

test('Gemini jawab na de (timeout) to DEMO fallback jawab mile', async () => {
  process.env.GEMINI_API_KEY = 'gemini-mock-key-123456';
  process.env.GEMINI_TIMEOUT_MS = '1000';
  ext.setGeminiClientFactoryForTest(async () => ({ models: { generateContent: () => new Promise((resolve) => setTimeout(() => resolve({ text: 'bahut der wala jawab' }), 1600)) } }));
  try {
    const started = Date.now();
    const r = await call('POST', '/api/ai/chat', { message: 'sinchai kab karu?' }, token);
    assert.ok(Date.now() - started < 1550, 'chat timeout se pehle jawab aana chahiye');
    assert.equal(r.status, 200); assert.equal(r.json.isDemo, true);
    assert.match(r.json.answer, /Sinchai/); assert.match(r.json.limitations, /Gemini call failed/);
  } finally {
    ext.setGeminiClientFactoryForTest(null);
    delete process.env.GEMINI_API_KEY; delete process.env.GEMINI_TIMEOUT_MS;
  }
});

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { loadEnv, parseEnv } = require('../src/env');

test('env loader: parses GOOGLE_CLIENT_ID, GEMINI_API_KEY, quotes, comments, CRLF', () => {
  const parsed = parseEnv('# note\r\nGOOGLE_CLIENT_ID=abc.apps.googleusercontent.com\r\nGEMINI_API_KEY="key-123"\r\nexport PORT=5000 # local\r\nEMPTY=\r\nBAD LINE\r\n');
  assert.equal(parsed.GOOGLE_CLIENT_ID, 'abc.apps.googleusercontent.com');
  assert.equal(parsed.GEMINI_API_KEY, 'key-123');
  assert.equal(parsed.PORT, '5000');
  assert.equal(parsed.EMPTY, '');
});

test('env loader: loads backend/.env file, real environment wins', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agrosetu-env-'));
  const file = path.join(dir, '.env');
  fs.writeFileSync(file, 'GOOGLE_CLIENT_ID=from-file\nGEMINI_API_KEY=gemini-from-file\n');
  const target = { GOOGLE_CLIENT_ID: 'already-set' };
  const r = loadEnv(file, target);
  assert.equal(r.loaded, true);
  assert.equal(target.GOOGLE_CLIENT_ID, 'already-set');
  assert.equal(target.GEMINI_API_KEY, 'gemini-from-file');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('env loader: missing .env file does not crash', () => {
  const r = loadEnv(path.join(os.tmpdir(), 'agrosetu-no-such-env-file-xyz', '.env'), {});
  assert.equal(r.loaded, false);
});

test('google config: public default bina .env, env override', () => {
  const { googleClientId, DEFAULT_GOOGLE_CLIENT_ID } = require('../src/googleConfig');
  assert.ok(DEFAULT_GOOGLE_CLIENT_ID.endsWith('.apps.googleusercontent.com'));
  assert.equal(googleClientId({}), DEFAULT_GOOGLE_CLIENT_ID);
  assert.equal(googleClientId({ GOOGLE_CLIENT_ID: '  abc.apps.googleusercontent.com ' }), 'abc.apps.googleusercontent.com');
  assert.equal(googleClientId({ GOOGLE_CLIENT_ID: '   ' }), DEFAULT_GOOGLE_CLIENT_ID);
});

require('./env').loadEnv(); // backend/.env: GOOGLE_CLIENT_ID, GEMINI_API_KEY, PORT, etc.
const app = require('./app');
const db = require('./db');
const { seed } = require('./seed');
const { googleClientId } = require('./googleConfig');
const ext = require('./services/external');
const PORT = process.env.PORT || 5000;
const VERSION = '2026-12-30.1';
const API_VERSION = 27;
(async () => {
  const mode = await db.connectDb();
  await seed();
  app.listen(PORT, '0.0.0.0', () => {
    console.log('========================================');
    console.log('✅ AgroSetu AI NEW backend chal raha hai');
    console.log(`   Version: ${VERSION} | apiVersion: ${API_VERSION}`);
    console.log(`   Port: ${PORT} | http://127.0.0.1:${PORT} | http://localhost:${PORT}`);
    console.log(`   Google login: ${googleClientId() ? 'configured ✅' : 'not configured'}`);
    console.log(`   Database: ${mode} | AI: ${ext.aiMode()}`);
    console.log('========================================');
  });
})().catch(e => { console.error('Failed to start:', e.message); process.exit(1); });

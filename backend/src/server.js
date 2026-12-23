require('./env').loadEnv(); // backend/.env: GOOGLE_CLIENT_ID, GEMINI_API_KEY, PORT, etc.
const app = require('./app');
const db = require('./db');
const { seed } = require('./seed');
const PORT = process.env.PORT || 5000;
(async () => {
  const mode = await db.connectDb();
  await seed();
  app.listen(PORT, () => console.log(`AgroSetu AI backend running on http://localhost:${PORT} (database: ${mode}, AI: ${process.env.GEMINI_API_KEY ? 'gemini' : 'demo'})`));
})().catch(e => { console.error('Failed to start:', e.message); process.exit(1); });

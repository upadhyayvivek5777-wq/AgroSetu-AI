// Google Client ID is public configuration, not a secret. Default included
// so fresh clone works with no .env step; GOOGLE_CLIENT_ID env overrides.
const DEFAULT_GOOGLE_CLIENT_ID = '591598565970-qfmrtvm319hhmf8qbcj7sc11ias8j45m.apps.googleusercontent.com';
function googleClientId(env = process.env) {
  return String(env.GOOGLE_CLIENT_ID || '').trim() || DEFAULT_GOOGLE_CLIENT_ID;
}
module.exports = { DEFAULT_GOOGLE_CLIENT_ID, googleClientId };

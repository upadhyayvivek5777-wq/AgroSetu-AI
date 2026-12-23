// Continue with Google: verify the Google ID token on the backend.
// The browser sends only the credential Google gave it; we ask Google
// (tokeninfo) whether it is genuine, then check audience/issuer/expiry.
// A verifier can be injected in tests so the configured path is mock-tested
// without a real Google account. Live login still needs a real client ID.
let verifierForTest = null;
function setGoogleTokenVerifierForTest(fn) { verifierForTest = fn; }

async function verifyGoogleIdToken(idToken, clientId, fetchImpl = fetch) {
  if (!idToken) throw new Error('missing credential');
  let p;
  if (verifierForTest) {
    p = await verifierForTest(idToken, clientId);
  } else {
    const r = await fetchImpl(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
    if (!r.ok) throw new Error('google rejected token');
    p = await r.json();
  }
  const issuers = ['accounts.google.com', 'https://accounts.google.com'];
  const emailVerified = p.email_verified === true || p.email_verified === 'true';
  const notExpired = !p.exp || Number(p.exp) * 1000 > Date.now();
  if (!p || p.aud !== clientId || !issuers.includes(p.iss) || !p.sub || !p.email || !emailVerified || !notExpired) {
    throw new Error('google token check failed');
  }
  return { sub: String(p.sub), email: String(p.email).trim().toLowerCase(), name: p.name || '' };
}

module.exports = { verifyGoogleIdToken, setGoogleTokenVerifierForTest };

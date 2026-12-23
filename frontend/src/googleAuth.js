// Continue with Google (Google Identity Services).
// The client ID is public configuration, not a secret. A default is included
// so a fresh clone works with no .env step; VITE_GOOGLE_CLIENT_ID overrides it.
export const DEFAULT_GOOGLE_CLIENT_ID = '591598565970-qfmrtvm319hhmf8qbcj7sc11ias8j45m.apps.googleusercontent.com';
export function googleClientId(env = import.meta.env) {
  return String(env?.VITE_GOOGLE_CLIENT_ID || '').trim() || DEFAULT_GOOGLE_CLIENT_ID;
}

let scriptPromise = null;

export function loadGoogleIdentityScript(doc = document) {
  if (typeof window !== 'undefined' && window.google?.accounts?.id) return Promise.resolve(window.google);
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    const existing = doc.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    const script = existing || doc.createElement('script');
    const done = () => {
      if (typeof window !== 'undefined' && window.google?.accounts?.id) resolve(window.google);
      else { scriptPromise = null; reject(new Error('Google login load nahi hua')); }
    };
    script.addEventListener('load', done, { once: true });
    script.addEventListener('error', () => { scriptPromise = null; reject(new Error('Google login load nahi hua')); }, { once: true });
    if (!existing) {
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      doc.head.appendChild(script);
    } else if (typeof window !== 'undefined' && window.google?.accounts?.id) {
      done();
    }
  });
  return scriptPromise;
}

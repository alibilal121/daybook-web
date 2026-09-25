/**
 * Sign in with Apple JS loader.
 */

let loaded = null;

export function loadAppleScript() {
  if (loaded) return loaded;
  loaded = new Promise((resolve, reject) => {
    if (window.AppleID?.auth) return resolve(window.AppleID);
    const s = document.createElement('script');
    s.src = 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js';
    s.async = true;
    s.defer = true;
    s.onload = () => resolve(window.AppleID);
    s.onerror = () => reject(new Error('Failed to load Apple Sign-In'));
    document.head.appendChild(s);
  });
  return loaded;
}

/** Trigger the Apple sign-in popup. Returns { identityToken, firstName, lastName }. */
export async function signInWithApple({ clientId, redirectURI }) {
  const AppleID = await loadAppleScript();
  AppleID.auth.init({
    clientId,
    scope: 'name email',
    redirectURI,
    usePopup: true,
  });
  const res = await AppleID.auth.signIn();
  const { authorization, user } = res;
  return {
    identityToken: authorization?.id_token,
    firstName: user?.name?.firstName || null,
    lastName: user?.name?.lastName || null,
  };
}

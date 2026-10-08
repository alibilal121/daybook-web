/**
 * Google Identity Services loader + helper.
 * Loads the GIS script once and exposes a helper to prompt one-tap / button flow.
 */

let loaded = null;

export function loadGoogleScript() {
  if (loaded) return loaded;
  loaded = new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve(window.google);
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.onload = () => resolve(window.google);
    s.onerror = () => reject(new Error('Failed to load Google Identity'));
    document.head.appendChild(s);
  });
  return loaded;
}

/** Render the official Google button into `container`. */
export async function renderGoogleButton(container, clientId, onCredential) {
  const google = await loadGoogleScript();
  google.accounts.id.initialize({
    client_id: clientId,
    callback: (res) => onCredential(res.credential),
    auto_select: false,
  });
  google.accounts.id.renderButton(container, {
    theme: 'outline',
    size: 'large',
    width: container.clientWidth || 320,
    text: 'continue_with',
  });
}

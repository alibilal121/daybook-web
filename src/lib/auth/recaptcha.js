/**
 * reCAPTCHA v3 loader + token getter.
 */

let loaded = null;

export function loadRecaptcha(siteKey) {
  if (!siteKey) return Promise.reject(new Error('No site key'));
  if (loaded) return loaded;
  loaded = new Promise((resolve, reject) => {
    if (window.grecaptcha?.execute) return resolve(window.grecaptcha);
    const s = document.createElement('script');
    s.src = 'https://www.google.com/recaptcha/api.js?render=' + encodeURIComponent(siteKey);
    s.async = true;
    s.defer = true;
    s.onload = () => resolve(window.grecaptcha);
    s.onerror = () => reject(new Error('Failed to load reCAPTCHA'));
    document.head.appendChild(s);
  });
  return loaded;
}

/** Get a fresh token for the given action (e.g. 'login', 'register'). */
export async function getRecaptchaToken(siteKey, action) {
  if (!siteKey) return null;
  try {
    const grecaptcha = await loadRecaptcha(siteKey);
    await new Promise((r) => grecaptcha.ready(r));
    return await grecaptcha.execute(siteKey, { action });
  } catch (e) {
    console.warn('recaptcha token failed:', e.message);
    return null;
  }
}

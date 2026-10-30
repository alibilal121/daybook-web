import { initializeApp, getApps } from 'firebase/app';
import { getMessaging, getToken, onMessage, isSupported } from 'firebase/messaging';

export const firebaseConfig = {
  apiKey: 'AIzaSyA-AVys17vC2pbyctiuxp-EQKU032T4lhI',
  authDomain: 'daybook-erydu.firebaseapp.com',
  projectId: 'daybook-erydu',
  storageBucket: 'daybook-erydu.firebasestorage.app',
  messagingSenderId: '121858009108',
  appId: '1:121858009108:web:6d10e244559465b2a91f01',
};

export const VAPID_KEY = 'BMnJZBGrF66OtsO_Y3P0yw-r6200exIoi-QwkI7rWjwJGQcW-emwrAg93KuCMZVqPtbRMqskmP3GRMVO_7Pd3CQ';

export function initFirebase() {
  if (typeof window === 'undefined') return null;
  if (getApps().length > 0) return getApps()[0];
  return initializeApp(firebaseConfig);
}

export async function registerAndGetToken() {
  try {
    if (!(await isSupported())) return null;
    initFirebase();
    const messaging = getMessaging();

    // Register service worker first
    const reg = await navigator.serviceWorker.register(
      '/firebase-messaging-sw.js',
      { scope: '/' }
    );

    // Ask for permission
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') {
      console.warn('[push] Permission:', perm);
      return null;
    }

    // Get token
    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: reg,
    });
    return token || null;
  } catch (err) {
    console.warn('[push] registerAndGetToken failed:', err.message);
    return null;
  }
}

export async function listenForegroundMessages(cb) {
  try {
    if (!(await isSupported())) return () => {};
    initFirebase();
    const messaging = getMessaging();
    return onMessage(messaging, cb);
  } catch {
    return () => {};
  }
}

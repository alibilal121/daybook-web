import { initializeApp, getApps } from 'firebase/app';
import { getMessaging, getToken, onMessage, isSupported } from 'firebase/messaging';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

export const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY || '';

export function initFirebase() {
  if (typeof window === 'undefined' || import.meta.env.VITE_ENABLE_FIREBASE !== 'true' || !firebaseConfig.apiKey || !firebaseConfig.projectId || !firebaseConfig.appId || !firebaseConfig.messagingSenderId) return null;
  if (getApps().length > 0) return getApps()[0];
  return initializeApp(firebaseConfig);
}

export async function registerAndGetToken() {
  try {
    if (!(await isSupported())) return null;
    if (!initFirebase()) return null;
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
    if (!initFirebase()) return () => {};
    const messaging = getMessaging();
    return onMessage(messaging, cb);
  } catch {
    return () => {};
  }
}

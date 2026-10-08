importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyA-AVys17vC2pbyctiuxp-EQKU032T4lhI",
  authDomain: "daybook-erydu.firebaseapp.com",
  projectId: "daybook-erydu",
  storageBucket: "daybook-erydu.firebasestorage.app",
  messagingSenderId: "121858009108",
  appId: "1:121858009108:web:6d10e244559465b2a91f01",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || 'Daybook';
  const options = {
    body: payload.notification?.body || '',
    icon: '/app/icons/Icon-192.png',
    badge: '/app/icons/Icon-192.png',
    data: payload.data || {},
  };
  self.registration.showNotification(title, options);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.action_url || event.notification.data?.clickUrl || '/app/';
  event.waitUntil(
    clients.matchAll({ type: 'window' }).then((list) => {
      for (const c of list) {
        if (c.url.includes('/app/') && 'focus' in c) return c.focus();
      }
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});

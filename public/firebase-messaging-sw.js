// Install the click handler before Firebase's handler to keep one navigation action.
self.addEventListener('notificationclick', event => {
  event.stopImmediatePropagation();
  event.notification.close();
  const data = event.notification.data || {};
  const fcm = data.FCM_MSG || {};
  const details = fcm.data || data;
  let target = details.action_url || details.clickUrl || fcm.fcmOptions?.link || '/notifications';
  if ((details.type === 'chat' || details.type === 'chat_message') && /^\d+$/.test(String(details.conversationId || ''))) target = '/chat/' + details.conversationId;
  let url;
  try { url = new URL(target, self.location.origin); } catch { url = new URL('/notifications', self.location.origin); }
  if (url.origin !== self.location.origin) url = new URL('/notifications', self.location.origin);
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async list => {
    const existing = list.find(client => new URL(client.url).origin === self.location.origin);
    if (existing) { await existing.navigate(url.href); return existing.focus(); }
    return clients.openWindow(url.href);
  }));
});
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');
firebase.initializeApp({
  apiKey: "AIzaSyA-AVys17vC2pbyctiuxp-EQKU032T4lhI",
  authDomain: "daybook-erydu.firebaseapp.com", projectId: "daybook-erydu",
  storageBucket: "daybook-erydu.firebasestorage.app", messagingSenderId: "121858009108",
  appId: "1:121858009108:web:6d10e244559465b2a91f01"
});
firebase.messaging().onBackgroundMessage(payload => {
  // Firebase already displays notification payloads; manually show data-only messages once.
  if (payload.notification) return;
  const data = payload.data || {};
  return self.registration.showNotification(data.title || 'اريدو', {
    body: data.body || '', icon: '/icons/Icon-192.png', badge: '/icons/Icon-192.png', data
  });
});

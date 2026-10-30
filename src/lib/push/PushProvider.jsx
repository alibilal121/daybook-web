import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../api/client';
const Ctx = createContext(null);
const supported = () => typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator;
export function PushProvider({ children }) {
  const { token: authToken } = useAuth();
  const currentAuth = useRef(authToken);
  currentAuth.current = authToken;
  const active = useRef(null);
  const pending = useRef(null);
  const maintenance = useRef(Promise.resolve());
  const unregister = (session, deviceToken) => fetch('https://realtime.erydu.com/api/learning/push/unregister', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session }, body: JSON.stringify({ token: deviceToken }), keepalive: true }).catch(() => {});
  const [token, setToken] = useState(null);
  const [status, setStatus] = useState('idle');
  const register = useCallback(async ({ requestPermission = true } = {}) => {
    const session = currentAuth.current;
    if (!session || !supported()) return null;
    if (!requestPermission && Notification.permission !== 'granted') return null;
    if (pending.current?.session === session) return pending.current.promise;
    const prior = pending.current?.promise;
    const permission = requestPermission && Notification.permission === 'default' ? Notification.requestPermission() : Promise.resolve(Notification.permission);
    const promise = (async () => {
      setStatus('registering');
      try {
        if (await permission !== 'granted') { setStatus('denied'); return null; }
        await maintenance.current;
        if (prior) await prior.catch(() => {});
        if (currentAuth.current !== session) return null;
        const { registerAndGetToken } = await import('./firebase');
        const deviceToken = await registerAndGetToken();
        if (currentAuth.current !== session) return null;
        if (!deviceToken) { setStatus(Notification.permission === 'denied' ? 'denied' : 'idle'); return null; }
        await api.post('/learning/push/register', { token: deviceToken, platform: 'web' });
        if (currentAuth.current !== session) { await unregister(session, deviceToken); return null; }
        active.current = { session, token: deviceToken };
        try { localStorage.setItem('push_token', deviceToken); } catch {}
        setToken(deviceToken); setStatus('enabled');
        return deviceToken;
      } catch {
        if (currentAuth.current === session) setStatus('error');
        return null;
      }
    })();
    pending.current = { session, promise };
    try { return await promise; } finally { if (pending.current?.promise === promise) pending.current = null; }
  }, []);
  useEffect(() => {
    let cancelled = false;
    let unsubscribe = () => {};
    const old = active.current;
    if (old && old.session !== authToken) {
      active.current = null;
      // Use the previous account's bearer explicitly; do not trigger Axios session interceptors.
      maintenance.current = maintenance.current.then(() => unregister(old.session, old.token));
      try { localStorage.removeItem('push_token'); } catch {}
    }
    setToken(null); setStatus('idle');
    if (!authToken || !supported()) return;
    register({ requestPermission: false });
    import('./firebase').then(async ({ listenForegroundMessages }) => {
      const stop = await listenForegroundMessages(payload => {
        if (cancelled || currentAuth.current !== authToken) return;
        const notification = payload.notification || payload.data || {};
        if (notification.title) toast.info(notification.title, { toastId: payload.messageId || undefined });
      });
      if (cancelled) stop(); else unsubscribe = stop;
    }).catch(() => {});
    const refresh = () => { if (!document.hidden) register({ requestPermission: false }); };
    document.addEventListener('visibilitychange', refresh);
    return () => { cancelled = true; unsubscribe(); document.removeEventListener('visibilitychange', refresh); };
  }, [authToken, register]);
  return <Ctx.Provider value={{ token, status, register }}>{children}</Ctx.Provider>;
}
export const usePush = () => useContext(Ctx) || { token: null, status: 'disabled', register: async () => null };

import {cookieMode,sessionReady,endBrowserSession} from '../browserSession';
import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/client';

const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(()=>{
    if(!cookieMode)return;
    let active=true;
    sessionReady.then(data=>{if(active){setToken(data?.token||null);if(data?.user)setUser(data.user);setLoading(false);}});
    return()=>{active=false};
  },[]);
  useEffect(() => {
    const cached = localStorage.getItem('user');
    if (token && cached) {
      try { setUser(JSON.parse(cached)); } catch {}
    }
    setLoading(false);

    // The cached copy can be stale or incomplete (older logins stored no
    // avatar/cover_url at all), so refresh it from the server on every mount.
    if (!token) return;
    let cancelled = false;
    api.get('/users/me')
      .then((r) => {
        if (cancelled || !r.data) return;
        setUser((u) => {
          const merged = { ...(u || {}), ...r.data };
          try { localStorage.setItem('user', JSON.stringify(merged)); } catch {}
          return merged;
        });
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [token]);

  const login = async (email, password, opts = {}) => {
    const { recaptchaToken } = opts;
    const body = { email, password };
    if (recaptchaToken) body.recaptchaToken = recaptchaToken;

    const r = await api.post('/users/login', body);

    // 2FA required — return the temp token so Login can show the modal
    if (r.status === 202 && r.data?.requires2FA) {
      return { requires2FA: true, tempToken: r.data.tempToken, username: r.data.username };
    }

    const { token: t, user: u } = r.data;
    localStorage.setItem('token', t);
    localStorage.setItem('user', JSON.stringify(u));
    setToken(t); setUser(u);
    return u;
  };

  const register = async (username, email, password, opts = {}) => {
    const { recaptchaToken } = opts;
    const body = { username, email, password };
    if (recaptchaToken) body.recaptchaToken = recaptchaToken;

    const r = await api.post('/users/register', body);
    const { token: t, user: u } = r.data;
    localStorage.setItem('token', t);
    localStorage.setItem('user', JSON.stringify(u));
    setToken(t); setUser(u);
    return u;
  };

  const loginWithGoogle = async (idToken) => {
    const r = await api.post('/auth/google', { idToken });
    const { token: t, user: u } = r.data;
    localStorage.setItem('token', t);
    localStorage.setItem('user', JSON.stringify(u));
    setToken(t); setUser(u);
    return u;
  };

  const loginWithApple = async (identityToken, firstName, lastName) => {
    const r = await api.post('/auth/apple', { identityToken, firstName, lastName });
    const { token: t, user: u } = r.data;
    localStorage.setItem('token', t);
    localStorage.setItem('user', JSON.stringify(u));
    setToken(t); setUser(u);
    return u;
  };

  const completeLogin = async (data) => {
    const { token: t, user: u } = data;
    localStorage.setItem('token', t);
    localStorage.setItem('user', JSON.stringify(u));
    setToken(t); setUser(u);
    return u;
  };

  // Merge a partial user patch and keep the localStorage cache in step, so the
  // change survives a reload instead of being overwritten by the stale copy.
  const updateUser = (patch) => {
    if (!patch) return;
    setUser((u) => {
      const merged = { ...(u || {}), ...patch };
      try { localStorage.setItem('user', JSON.stringify(merged)); } catch {}
      return merged;
    });
  };

  const logout = () => {
    if(cookieMode)void endBrowserSession();
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null); setUser(null);
  };

  return (
    <Ctx.Provider value={{
      updateUser, user, token, loading, login, register, logout, completeLogin, loginWithGoogle, loginWithApple, isAuthenticated: !!token }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);

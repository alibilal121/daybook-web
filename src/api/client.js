import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://realtime.erydu.com/api',
  timeout: 20000,
});

api.interceptors.request.use((c) => {
  const t = localStorage.getItem('token');
  if (t) c.headers.Authorization = `Bearer ${t}`;
  // Content localization — API uses this to pick *_ar columns vs English
  const lang = localStorage.getItem('lang') || localStorage.getItem('locale') || document.documentElement.lang || 'ar';
  c.headers['x-lang'] = lang === 'ar' ? 'ar' : 'en';
  return c;
});

api.interceptors.response.use(
  (r) => r,
  (e) => {
    if (e.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(e);
  }
);

export default api;

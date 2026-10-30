import {cookieMode,sessionReady,csrfToken} from '../browserSession';
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://realtime.erydu.com/api',
  timeout: 20000,
});

api.interceptors.request.use(async (c) => {
  if(cookieMode){
    await sessionReady;
    c.withCredentials=true;
    c.headers['x-erydu-client']='web';
    if(!['get','head','options'].includes((c.method||'get').toLowerCase()))c.headers['x-erydu-csrf']=await csrfToken();
  }

  const t = localStorage.getItem('token');
  if (t && !cookieMode) c.headers.Authorization = `Bearer ${t}`;
  if(cookieMode)delete c.headers.Authorization;
  // Content localization — API uses this to pick *_ar columns vs English
  const lang = localStorage.getItem('lang') || localStorage.getItem('locale') || document.documentElement.lang || 'ar';
  c.headers['x-lang'] = lang === 'ar' ? 'ar' : 'en';
  // The language course the learner is studying: stories, radio, vocabulary, speaking… follow it.
  const course = localStorage.getItem('learning_course_id');
  if (course && !c.headers['x-learning-course']) c.headers['x-learning-course'] = course;
  return c;
});

api.interceptors.response.use(
  (r) => {
    if(r.data?.token?.startsWith?.('cookie-session:'))localStorage.removeItem('erydu:logout-pending:web');
    // School books live in the school section, never in a language catalog.
    // Apply this centrally so courses, pickers and dashboard counts agree.
    const path = (r.config?.url || '').split('?')[0].replace(/\/$/, '');
    if (path.endsWith('/learning/courses') && Array.isArray(r.data)) {
      r.data = r.data.filter(course => course?.id !== 'school');
    }
    return r;
  },
  (e) => {
    if(cookieMode && e.response?.data?.code==='CSRF_INVALID' && !e.config?._csrfRetried){
      const config=e.config;config._csrfRetried=true;
      return csrfToken(true).then(()=>api(config));
    }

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

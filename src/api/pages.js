import api from './client';

// Public endpoints live under /api/legal/pages/* — see routes/legalRoutes.js
//   GET /api/legal/pages              — list published
//   GET /api/legal/pages?footer=1     — footer-only
//   GET /api/legal/pages/:slug        — one page by slug
const base = '/legal/pages';

export const pagesApi = {
  getBySlug: (slug) => api.get(`${base}/${slug}`).then(r => r.data),
  list:      (params = {}) => api.get(base, { params }).then(r => r.data),
};

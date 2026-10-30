import api from './client';
const base = '/adventure';

export const adventureApi = {
  // ---- user identity (used by the avatar picker) ----
  getMyProfile:   () => api.get('/users/me').then(r => r.data),
  updateProfile:  (patch) => api.patch('/users/me', patch).then(r => r.data),

  listLocations:  () => api.get(`${base}/locations`).then(r => r.data),
  listBooks:      () => api.get(`${base}/books`).then(r => r.data),
  bookGates:      (id) => api.get(`${base}/books/${id}/gates`).then(r => r.data),
  worldTree:      () => api.get(`${base}/world-tree`).then(r => r.data),
  getLocation:    (id) => api.get(`${base}/locations/${id}`).then(r => r.data),
  listBases:      () => api.get(`${base}/avatars/bases`).then(r => r.data),
  listCosmetics:  () => api.get(`${base}/avatars/cosmetics`).then(r => r.data),
  getMyAvatar:    () => api.get(`${base}/avatars/me`).then(r => r.data),
  selectAvatar:   (base_id) => api.post(`${base}/avatars/select`, { base_id }).then(r => r.data),
  equipAvatar:    (body) => api.put(`${base}/avatars/equip`, body).then(r => r.data),
  buyCosmetic:    (cosmetic_id) => api.post(`${base}/avatars/buy`, { cosmetic_id }).then(r => r.data),
  getProgress:    () => api.get(`${base}/progress`).then(r => r.data),
  advance:        (lesson_id, score) => api.post(`${base}/progress/advance`, { lesson_id, score }).then(r => r.data),
  getPassport:    () => api.get(`${base}/passport`).then(r => r.data),
  finishSession:  (body) => api.post(`${base}/finish-session`, body).then(r => r.data),
  listQuests:     () => api.get(`${base}/quests`).then(r => r.data),
  claimQuest:     (id) => api.post(`${base}/quests/${id}/claim`).then(r => r.data),
    getGate:        (lessonId, bookId) => api.get(`${base}/gate/${encodeURIComponent(lessonId)}`, { params: bookId ? { book: bookId } : {} }).then(r => r.data),
checkBookAnswer: (lessonId, bookId, body) => api.post(`${base}/gate/${encodeURIComponent(lessonId)}/check`, body, {params: bookId ? {book:bookId} : {}}).then(r => r.data),
getInventory:   () => api.get(`${base}/inventory`).then(r => r.data),
};

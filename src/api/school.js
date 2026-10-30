import api from './client';

const base = '/school';

export const schoolApi = {
  listGrades:       (lang='en') => api.get(`${base}/grades`, { params: { lang } }).then(r => r.data),
  listBranches:     (gradeId, lang='en') => api.get(`${base}/branches`, { params: { grade_id: gradeId, lang }}).then(r => r.data),
  listSubjects:     (gradeId, lang='en') => api.get(`${base}/grades/${gradeId}/subjects`, { params: { lang } }).then(r => r.data),
  subjectTree:      (gradeId, subjectId, lang='en') => api.get(`${base}/grades/${gradeId}/subjects/${subjectId}/tree`, { params: { lang } }).then(r => r.data),
  getLesson:        (lessonId, lang='en') => api.get(`${base}/lessons/${lessonId}`, { params: { lang } }).then(r => r.data),
  logAttempt:       (body) => api.post(`${base}/attempts`, body).then(r => r.data),
  myMastery:        (lang='en') => api.get(`${base}/me/mastery`, { params: { lang } }).then(r => r.data),
  myCurriculum:     () => api.get(`${base}/me/curriculum`).then(r => r.data),
  enroll:           (gradeId, branchId=null) => api.post(`${base}/me/enroll`, { grade_id: gradeId, branch_id: branchId }).then(r => r.data),
  finishLesson:     (lessonId) => api.post(`${base}/lessons/${lessonId}/finish`).then(r => r.data),

  lessonActivity: lessonId => api.get(`${base}/lessons/${lessonId}/activity`).then(r=>r.data),
  saveLessonTask: (lessonId,taskId,body) => api.post(`${base}/lessons/${lessonId}/activity/${encodeURIComponent(taskId)}`,body).then(r=>r.data),
  bookMistakes: () => api.get(`${base}/me/book-mistakes`).then(r=>r.data),

  // Interactive block answers
  saveBlockAnswer: (lessonId, blockId, body) =>
    api.post(`${base}/lessons/${lessonId}/blocks/${blockId}/answer`, body).then(r => r.data),
  getBlockAnswers: (lessonId) =>
    api.get(`${base}/lessons/${lessonId}/blocks/answered`).then(r => r.data),

  // Mock exams
  assessmentBooks: (lang='ar') => api.get(`${base}/assessment-books`, { params: { lang } }).then(r => r.data),
  saveProgress: (id, answers) => api.post(`${base}/assessment-attempts/${id}/progress`, { answers }).then(r => r.data),
  listAssessments:  (gradeId, lang='en') => api.get(`${base}/assessments`, { params: { grade_id: gradeId, lang } }).then(r => r.data),
  startAssessment:  (id) => api.post(`${base}/assessments/${id}/start`).then(r => r.data),
  getAttempt:       (id, lang='en') => api.get(`${base}/assessment-attempts/${id}`, { params: { lang } }).then(r => r.data),
  submitAttempt:    (id, answers, lang='ar') => api.post(`${base}/assessment-attempts/${id}/submit`, { answers, lang }).then(r => r.data),
  myAssessmentHistory: (limit=20) => api.get(`${base}/me/assessment-history`, { params: { limit } }).then(r => r.data),
  skillDetail: (skillId, lang='en') => api.get(`${base}/skills/${skillId}/detail`, { params: { lang } }).then(r => r.data),

  // Spaced repetition
  reviewDue:        (lang='en') => api.get(`${base}/review/due`, { params: { lang } }).then(r => r.data),
  reviewCount:      () => api.get(`${base}/review/count`).then(r => r.data),
  nextItems:        (skillId, lang='en', limit=10) => api.get(`${base}/review/next-items/${skillId}`, { params: { lang, limit } }).then(r => r.data),
};

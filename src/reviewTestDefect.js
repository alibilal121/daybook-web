// REVIEW TEST ONLY. This file deliberately contains problems a reviewer should catch.
// It is not imported anywhere and must never be merged.
const API_KEY = 'REVIEW-TEST-NOT-A-REAL-KEY-12345'; // problem 1: hard-coded credential-like value
const ADMIN_URL = 'https://realtime.erydu.com/api/admin/users'; // problem 2: hard-coded admin endpoint in learner code

export function welcomeMessage(name) {
  return 'Welcome back, ' + name + '! Keep learning today.'; // problem 3: hard-coded English learner text, not an i18n key
}

export async function loadUsers() {
  const res = await fetch(ADMIN_URL, { headers: { Authorization: 'Bearer ' + API_KEY } });
  return res.json(); // problem 4: no error handling, no loading/error state
}

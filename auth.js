// ─── AUTH UTILITY ─────────────────────────────────────────────────────────────
const AUTH_KEY = 'dlml_user';

function authGetUser() {
  try { return JSON.parse(localStorage.getItem(AUTH_KEY)); } catch { return null; }
}
function authLogin(user) { localStorage.setItem(AUTH_KEY, JSON.stringify(user)); }
function authLogout() { localStorage.removeItem(AUTH_KEY); window.location.href = 'login.html'; }

// Guard: redirect to login if not authenticated
function requireAuth() {
  const user = authGetUser();
  if (!user) { window.location.href = 'login.html'; return null; }
  return user;
}

// Populate any element with class .user-name / .user-email
function renderUserInfo() {
  const user = authGetUser();
  if (!user) return;
  document.querySelectorAll('.user-name').forEach(el => el.textContent = user.name);
  document.querySelectorAll('.user-email').forEach(el => el.textContent = user.email);
  document.querySelectorAll('.user-avatar').forEach(el => el.textContent = user.name[0].toUpperCase());
}

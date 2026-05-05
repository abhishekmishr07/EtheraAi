/* ── Session helpers ── */
function getToken()  { return localStorage.getItem('tm_token'); }
function getUser()   { const r = localStorage.getItem('tm_user'); return r ? JSON.parse(r) : null; }
function setSession(token, user) {
  localStorage.setItem('tm_token', token);
  localStorage.setItem('tm_user', JSON.stringify(user));
}
function clearSession() {
  localStorage.removeItem('tm_token');
  localStorage.removeItem('tm_user');
}

/* ── Core fetch wrapper ── */
async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${window.API_BASE_URL}${path}`, { ...options, headers });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : {}; }
  catch { data = { message: text || 'Invalid response' }; }

  if (!res.ok) {
    const err = new Error(data.message || res.statusText);
    err.status = res.status;
    throw err;
  }
  return data;
}

export { api, getToken, getUser, setSession, clearSession };

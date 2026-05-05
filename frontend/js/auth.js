import { api, setSession, getToken } from './api.js';

const DEMO = {
  admin:  { email: 'admin@test.com',  password: 'admin123'  },
  member: { email: 'member@test.com', password: 'member123' },
};

/* ── Helpers ── */
function showError(panelId, msg) {
  const wrap = document.getElementById(`${panelId}-error`);
  const text = document.getElementById(`${panelId}-error-text`);
  if (!wrap) return;
  if (msg) {
    if (text) text.textContent = msg;
    wrap.classList.remove('hidden');
    wrap.classList.add('show');
    wrap.classList.add('shake');
    setTimeout(() => wrap.classList.remove('shake'), 450);
  } else {
    wrap.classList.add('hidden');
    wrap.classList.remove('show');
  }
}

function setBusy(formId, busy, label) {
  const form = document.getElementById(formId);
  if (!form) return;
  form.querySelectorAll('input,textarea,select,button').forEach(el => {
    el.disabled = busy;
    if (el.type === 'submit' && label) {
      if (busy) { el.dataset.label = el.textContent; el.innerHTML = `<span class="spinner"></span> ${label}`; }
      else { el.textContent = el.dataset.label || el.textContent; }
    }
  });
}

function setDemoBusy(busy) {
  ['btn-demo-admin','btn-demo-member'].forEach(id => {
    const b = document.getElementById(id);
    if (b) b.disabled = busy;
  });
}

/* ── Login ── */
async function handleLogin(e) {
  e.preventDefault();
  showError('login', '');
  const email    = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  setBusy('form-login', true, 'Signing in…');
  setDemoBusy(true);
  try {
    const data = await api('/api/auth/login', { method:'POST', body: JSON.stringify({ email, password }) });
    setSession(data.token, data.user);
    window.location.href = 'dashboard.html';
  } catch(err) {
    showError('login', err.message);
  } finally {
    setBusy('form-login', false);
    setDemoBusy(false);
  }
}

/* ── Signup ── */
async function handleSignup(e) {
  e.preventDefault();
  showError('signup', '');
  const name     = document.getElementById('signup-name').value.trim();
  const email    = document.getElementById('signup-email').value.trim();
  const password = document.getElementById('signup-password').value;
  setBusy('form-signup', true, 'Creating account…');
  setDemoBusy(true);
  try {
    const data = await api('/api/auth/signup', { method:'POST', body: JSON.stringify({ name, email, password }) });
    setSession(data.token, data.user);
    window.location.href = 'dashboard.html';
  } catch(err) {
    showError('signup', err.message);
  } finally {
    setBusy('form-signup', false);
    setDemoBusy(false);
  }
}

/* ── Demo login ── */
async function demoLogin(role) {
  const creds = DEMO[role];
  if (!creds) return;
  showError('login', '');
  // Fill form for visual feedback
  const emailEl = document.getElementById('login-email');
  const passEl  = document.getElementById('login-password');
  if (emailEl) emailEl.value = creds.email;
  if (passEl)  passEl.value  = creds.password;
  document.getElementById('tab-login')?.click();
  setBusy('form-login', true, 'Signing in…');
  setDemoBusy(true);
  try {
    const data = await api('/api/auth/login', { method:'POST', body: JSON.stringify(creds) });
    setSession(data.token, data.user);
    window.location.href = 'dashboard.html';
  } catch(err) {
    showError('login', err.message);
  } finally {
    setBusy('form-login', false);
    setDemoBusy(false);
  }
}

/* ── Init ── */
function init() {
  // Do not force-redirect from login page when a stale token exists.
  // Users should explicitly sign in again from the auth page.
  document.getElementById('form-login')?.addEventListener('submit', handleLogin);
  document.getElementById('form-signup')?.addEventListener('submit', handleSignup);
  document.getElementById('btn-demo-admin')?.addEventListener('click', () => demoLogin('admin'));
  document.getElementById('btn-demo-member')?.addEventListener('click', () => demoLogin('member'));
}

init();

import { api, setSession, getToken } from './api.js';

const DEMO = {
  admin: { email: 'admin@test.com', password: 'admin123' },
  member: { email: 'member@test.com', password: 'member123' },
};

function showError(el, msg) {
  if (!el) return;
  el.textContent = msg || '';
  el.classList.toggle('hidden', !msg);
}

function initTabs() {
  const tabLogin = document.getElementById('tab-login');
  const tabSignup = document.getElementById('tab-signup');
  const panelLogin = document.getElementById('panel-login');
  const panelSignup = document.getElementById('panel-signup');

  tabLogin?.addEventListener('click', () => {
    tabLogin.classList.add('border-indigo-500', 'text-indigo-600');
    tabLogin.classList.remove('border-transparent', 'text-slate-500');
    tabSignup?.classList.remove('border-indigo-500', 'text-indigo-600');
    tabSignup?.classList.add('border-transparent', 'text-slate-500');
    panelLogin?.classList.remove('hidden');
    panelSignup?.classList.add('hidden');
  });

  tabSignup?.addEventListener('click', () => {
    tabSignup?.classList.add('border-indigo-500', 'text-indigo-600');
    tabSignup?.classList.remove('border-transparent', 'text-slate-500');
    tabLogin?.classList.remove('border-indigo-500', 'text-indigo-600');
    tabLogin?.classList.add('border-transparent', 'text-slate-500');
    panelSignup?.classList.remove('hidden');
    panelLogin?.classList.add('hidden');
  });
}

function setFormBusy(form, busy, labelBusy) {
  if (!form) return;
  form.querySelectorAll('button[type="submit"], input, select, textarea').forEach((el) => {
    if (el.type === 'submit' || el.tagName === 'BUTTON') {
      el.disabled = busy;
      if (labelBusy && (el.type === 'submit' || el.tagName === 'BUTTON')) {
        if (busy) {
          el.dataset.label = el.textContent;
          el.textContent = labelBusy;
        } else if (el.dataset.label) {
          el.textContent = el.dataset.label;
        }
      }
    } else {
      el.disabled = busy;
    }
  });
}

function setDemoBusy(busy) {
  ['btn-demo-admin', 'btn-demo-member'].forEach((id) => {
    const b = document.getElementById(id);
    if (b) b.disabled = busy;
  });
}

async function handleLogin(e) {
  e.preventDefault();
  const errEl = document.getElementById('login-error');
  showError(errEl, '');
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const form = e.target;
  setFormBusy(form, true, 'Signing in…');
  setDemoBusy(true);
  try {
    const data = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setSession(data.token, data.user);
    window.location.href = 'dashboard.html';
  } catch (err) {
    showError(errEl, err.message);
  } finally {
    setFormBusy(form, false);
    setDemoBusy(false);
  }
}

async function handleSignup(e) {
  e.preventDefault();
  const errEl = document.getElementById('signup-error');
  showError(errEl, '');
  const name = document.getElementById('signup-name').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const password = document.getElementById('signup-password').value;
  const form = e.target;
  setFormBusy(form, true, 'Creating account…');
  setDemoBusy(true);
  try {
    const data = await api('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    setSession(data.token, data.user);
    window.location.href = 'dashboard.html';
  } catch (err) {
    showError(errEl, err.message);
  } finally {
    setFormBusy(form, false);
    setDemoBusy(false);
  }
}

async function demoLogin(role) {
  const creds = DEMO[role];
  if (!creds) return;
  const errEl = document.getElementById('login-error');
  showError(errEl, '');
  document.getElementById('login-email').value = creds.email;
  document.getElementById('login-password').value = creds.password;
  document.getElementById('tab-login')?.click();
  const loginForm = document.getElementById('form-login');
  setFormBusy(loginForm, true, 'Signing in…');
  setDemoBusy(true);
  try {
    const data = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: creds.email, password: creds.password }),
    });
    setSession(data.token, data.user);
    window.location.href = 'dashboard.html';
  } catch (err) {
    showError(errEl, err.message);
  } finally {
    setFormBusy(loginForm, false);
    setDemoBusy(false);
  }
}

function init() {
  if (getToken()) {
    window.location.href = 'dashboard.html';
    return;
  }
  initTabs();
  document.getElementById('form-login')?.addEventListener('submit', handleLogin);
  document.getElementById('form-signup')?.addEventListener('submit', handleSignup);
  document.getElementById('btn-demo-admin')?.addEventListener('click', () => demoLogin('admin'));
  document.getElementById('btn-demo-member')?.addEventListener('click', () => demoLogin('member'));
}

init();

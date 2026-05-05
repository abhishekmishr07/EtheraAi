import { api, getToken, getUser, clearSession } from './api.js';

/* ── State ── */
let currentUser = null;
let projects    = [];
let tasks       = [];
let selectedProjectId = null;

const $ = id => document.getElementById(id);

/* ── Helpers ── */
const toast = (msg, type='info') => window._toast?.(msg, type);
const openModal  = id => window._openModal?.(id);
const closeModal = id => window._closeModal?.(id);
const getFilter  = () => window._getActiveFilter?.() ?? 'all';

function escapeHtml(s) {
  const d = document.createElement('div'); d.textContent = s; return d.innerHTML;
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(undefined, { year:'numeric', month:'short', day:'numeric' });
}

function isOverdue(task) {
  if (!task.deadline || task.status === 'completed') return false;
  return new Date(task.deadline) < new Date();
}

function getInitials(name='') {
  return name.split(' ').map(w=>w[0]||'').join('').toUpperCase().slice(0,2) || '?';
}

function animateCounter(el, end) {
  if (!el) return;
  let v=0; const step = Math.max(1, Math.ceil(end/40));
  const t = setInterval(()=>{ v=Math.min(v+step,end); el.textContent=v; if(v>=end)clearInterval(t); },25);
}

/* ── Stat Cards ── */
function renderStats() {
  const total     = tasks.length;
  const completed = tasks.filter(t=>t.status==='completed').length;
  const pending   = tasks.filter(t=>t.status==='pending').length;
  const overdue   = tasks.filter(t=>isOverdue(t)).length;
  const pct       = total ? Math.round((completed/total)*100) : 0;

  const cards = [
    { id:'stat-total',     icon:'📋', label:'Total Tasks',     value:total,     color:'#6366f1', bg:'rgba(99,102,241,.12)' },
    { id:'stat-completed', icon:'✅', label:'Completed',       value:completed, color:'#10b981', bg:'rgba(16,185,129,.12)' },
    { id:'stat-pending',   icon:'⏳', label:'Pending',         value:pending,   color:'#f59e0b', bg:'rgba(245,158,11,.12)' },
    { id:'stat-overdue',   icon:'🔴', label:'Overdue',         value:overdue,   color:'#ef4444', bg:'rgba(239,68,68,.12)'  },
  ];

  cards.forEach(({ id, icon, label, value, color, bg }) => {
    const el = $(id);
    if (!el) return;
    el.innerHTML = `
      <div class="stat-icon" style="background:${bg};">
        <span style="font-size:1.4rem;">${icon}</span>
      </div>
      <div class="stat-value" style="color:${color};" data-end="${value}">0</div>
      <div class="stat-label">${label}</div>`;
    animateCounter(el.querySelector('.stat-value'), value);
  });

  // Progress bar
  const pw = $('progress-wrap');
  if (pw && total > 0) {
    pw.style.display = 'block';
    setTimeout(() => {
      $('progress-fill').style.width = pct + '%';
      $('progress-pct').textContent  = pct + '%';
    }, 200);
  }
}

/* ── Project list in sidebar ── */
function renderProjectNav() {
  const list = $('project-nav-list');
  if (!list) return;
  list.innerHTML = '';
  if (!projects.length) {
    list.innerHTML = '<p style="font-size:.8rem;color:var(--text-muted);padding:8px 12px;">No projects yet.</p>';
    return;
  }
  projects.forEach(p => {
    const colors = ['#6366f1','#10b981','#f59e0b','#8b5cf6','#38bdf8','#ef4444'];
    const color  = colors[projects.indexOf(p) % colors.length];
    const pill   = document.createElement('div');
    pill.className = 'project-pill' + (String(p._id) === String(selectedProjectId) ? ' active' : '');
    pill.innerHTML = `
      <span class="project-dot" style="background:${color};"></span>
      <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(p.name)}</span>`;
    pill.addEventListener('click', () => { selectedProjectId = p._id; renderProjectNav(); loadTasks(); });
    list.appendChild(pill);
  });
}

/* ── Admin sidebar actions ── */
function renderAdminNav() {
  const isAdmin = currentUser?.role === 'admin';
  const section = $('admin-section');
  const actions = $('admin-nav-actions');
  if (!section || !actions) return;
  if (!isAdmin) { section.style.display='none'; actions.style.display='none'; return; }
  section.style.display = 'block';
  actions.style.display = 'block';
  actions.innerHTML = `
    <div class="nav-item" id="nav-new-project">
      <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7a2 2 0 012-2h4l2 3h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/></svg>
      <span class="nav-label">New Project</span>
    </div>
    <div class="nav-item" id="nav-add-member">
      <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>
      <span class="nav-label">Add Member</span>
    </div>`;
  $('nav-new-project')?.addEventListener('click', () => openModal('modal-project'));
  $('nav-add-member')?.addEventListener('click',  () => openModal('modal-member'));
}

/* ── Load projects ── */
async function loadProjects() {
  try {
    const res = await api('/api/projects');
    // Backend returns either a bare array or {data:[]}
    projects = Array.isArray(res) ? res : (res.data || []);
    if (!selectedProjectId && projects.length) selectedProjectId = projects[0]._id;
    renderProjectNav();
    renderAdminNav();
    updateTitle();
  } catch(err) {
    if (err.status===401) { clearSession(); window.location.href='index.html'; }
    else toast(err.message,'error');
  }
}

function updateTitle() {
  const proj = projects.find(p=>String(p._id)===String(selectedProjectId));
  $('tasks-project-label').textContent = proj ? proj.name : 'Select a project';
}

/* ── Load tasks ── */
async function loadTasks() {
  try {
    const isAdmin = currentUser?.role === 'admin';
    const endpoint = isAdmin
      ? (selectedProjectId ? `/api/tasks/project/${selectedProjectId}` : null)
      : '/api/tasks/my';

    if (!endpoint) {
      tasks = [];
    } else {
      const res = await api(endpoint);
      tasks = Array.isArray(res) ? res : (res.data || []);
      if (!isAdmin && selectedProjectId) {
        tasks = tasks.filter((task) => String(task.projectId?._id || task.projectId) === String(selectedProjectId));
      }
    }

    renderStats();
    renderTasks();
    updateTitle();
  } catch(err) {
    toast(err.message,'error');
  }
}

/* ── Render task cards ── */
function renderTasks() {
  const filter = getFilter();
  const now    = new Date();
  let filtered = tasks;
  if (filter === 'overdue')    filtered = tasks.filter(t => isOverdue(t));
  else if (filter !== 'all')   filtered = tasks.filter(t => t.status === filter);

  const grid  = $('task-grid');
  const empty = $('task-empty');
  if (!grid) return;
  grid.innerHTML = '';
  if (!filtered.length) { empty?.classList.remove('hidden'); return; }
  empty?.classList.add('hidden');

  filtered.forEach((t, i) => {
    const overdue  = isOverdue(t);
    const assignee = t.assignedTo?.name || '—';
    const isAdmin  = currentUser?.role === 'admin';
    const mine     = currentUser && String(t.assignedTo?._id || t.assignedTo) === String(currentUser.id);
    const canEdit  = isAdmin || mine;

    let badgeClass = 'badge-pending';
    if      (overdue)                   badgeClass = 'badge-overdue';
    else if (t.status === 'completed')  badgeClass = 'badge-completed';
    else if (t.status === 'in-progress')badgeClass = 'badge-progress';

    const statusLabel = overdue ? 'overdue' : t.status;

    const statusWidget = canEdit
      ? `<select class="status-select" data-task-status="${t._id}">
           <option value="pending"     ${t.status==='pending'    ?'selected':''}>⏳ Pending</option>
           <option value="in-progress" ${t.status==='in-progress'?'selected':''}>🔵 In Progress</option>
           <option value="completed"   ${t.status==='completed'  ?'selected':''}>✅ Completed</option>
         </select>`
      : `<span class="badge ${badgeClass}">${statusLabel}</span>`;

    const deleteBtn = isAdmin
      ? `<button class="btn btn-ghost btn-sm" data-delete-task="${t._id}" style="color:var(--red);border-color:transparent;padding:4px 8px;" title="Delete">
           <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>
         </button>`
      : '';

    const initials = getInitials(assignee);

    const card = document.createElement('div');
    card.className = `task-card fade-up ${overdue ? 'overdue' : ''}`;
    card.style.animationDelay = `${i * 0.04}s`;
    card.innerHTML = `
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:12px;">
        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
          <span class="badge ${badgeClass}" style="flex-shrink:0;">${statusLabel}</span>
          <h3 style="font-weight:600;font-size:.9rem;color:var(--text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(t.title)}</h3>
        </div>
        ${deleteBtn}
      </div>
      ${t.description ? `<p style="font-size:.82rem;color:var(--text-muted);margin-bottom:14px;line-height:1.55;">${escapeHtml(t.description)}</p>` : ''}
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:14px;">
        <div style="display:flex;align-items:center;gap:6px;">
          <div class="avatar" style="width:24px;height:24px;font-size:.68rem;">${initials}</div>
          <span style="font-size:.78rem;color:var(--text-muted);">${escapeHtml(assignee)}</span>
        </div>
        <span style="font-size:.78rem;color:${overdue?'var(--red)':'var(--text-muted)'};font-weight:${overdue?'600':'400'};">
          ${overdue?'⚠️ ':''}Due ${formatDate(t.deadline)}
        </span>
      </div>
      <div style="border-top:1px solid var(--border);padding-top:12px;display:flex;align-items:center;justify-content:space-between;">
        <span style="font-size:.75rem;color:var(--text-muted);">Status</span>
        ${statusWidget}
      </div>`;
    grid.appendChild(card);
  });

  /* ── Status change ── */
  grid.querySelectorAll('[data-task-status]').forEach(sel => {
    sel.addEventListener('change', async e => {
      const id     = e.target.getAttribute('data-task-status');
      const status = e.target.value;
      const task   = tasks.find(x=>x._id===id);
      if (!task) return;
      try {
        await api(`/api/tasks/${id}`, { method:'PATCH', body: JSON.stringify({ status }) });
        task.status = status;
        renderStats();
        toast(`Task marked as ${status}`,'success');
      } catch(err) {
        e.target.value = task.status;
        toast(err.message,'error');
      }
    });
  });

  /* ── Delete task ── */
  grid.querySelectorAll('[data-delete-task]').forEach(btn => {
    btn.addEventListener('click', async e => {
      const id = btn.getAttribute('data-delete-task');
      if (!confirm('Delete this task? This cannot be undone.')) return;
      try {
        await api(`/api/tasks/${id}`, { method:'DELETE' });
        tasks = tasks.filter(t=>t._id!==id);
        renderStats();
        renderTasks();
        toast('Task deleted','success');
      } catch(err) { toast(err.message,'error'); }
    });
  });
}

/* expose for filter buttons */
window._renderTasks = renderTasks;

/* ── Populate assignee dropdown ── */
function populateAssignees() {
  const sel  = $('task-assignee');
  if (!sel || !selectedProjectId) return;
  const proj = projects.find(p=>String(p._id)===String(selectedProjectId));
  sel.innerHTML = '';
  if (!proj?.members?.length) {
    sel.innerHTML = '<option disabled value="">No members in this project</option>';
    return;
  }
  proj.members.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m._id;
    opt.textContent = `${m.name} (${m.email})`;
    sel.appendChild(opt);
  });
}

/* ── Form: new project ── */
async function submitNewProject(e) {
  e.preventDefault();
  const name = $('project-name').value.trim();
  const description = $('project-desc').value.trim();
  if (!name) { toast('Project name is required', 'error'); return; }
  try {
    await api('/api/projects', { method:'POST', body: JSON.stringify({ name, description }) });
    closeModal('modal-project');
    $('form-new-project')?.reset();
    await loadProjects();
    await loadTasks();
    toast('Project created!','success');
  } catch(err) { toast(err.message,'error'); }
}

/* ── Form: add member ── */
async function submitAddMember(e) {
  e.preventDefault();
  if (!selectedProjectId) { toast('Select a project first','error'); return; }
  const email = $('member-email').value.trim();
  if (!email) { toast('Email is required', 'error'); return; }
  try {
    await api(`/api/projects/${selectedProjectId}/members`, { method:'POST', body: JSON.stringify({ email }) });
    closeModal('modal-member');
    $('form-add-member')?.reset();
    await loadProjects();
    toast('Member added!','success');
  } catch(err) { toast(err.message,'error'); }
}

/* ── Form: new task ── */
async function submitNewTask(e) {
  e.preventDefault();
  if (!selectedProjectId) { toast('Select a project first','error'); return; }
  const title       = $('task-title').value.trim();
  const description = $('task-description').value.trim();
  const assignedTo  = $('task-assignee').value;
  const deadline    = $('task-deadline').value;
  const body = { title, description, assignedTo, projectId: selectedProjectId };
  if (deadline) body.deadline = new Date(deadline).toISOString();
  try {
    await api('/api/tasks', { method:'POST', body: JSON.stringify(body) });
    closeModal('modal-task');
    $('form-new-task')?.reset();
    await loadTasks();
    toast('Task created!','success');
  } catch(err) { toast(err.message,'error'); }
}

/* ── Topbar user info ── */
function setupTopbar() {
  const name = currentUser?.name || 'User';
  const role = currentUser?.role || 'member';
  $('topbar-avatar').textContent  = getInitials(name);
  $('topbar-name').textContent    = name;
  $('menu-user-name').textContent = name;
  $('menu-user-email').textContent= currentUser?.email || '';
  $('menu-role-badge').textContent= role.charAt(0).toUpperCase()+role.slice(1);
  $('page-sub').textContent = `Welcome back, ${name.split(' ')[0]} 👋`;

  const isAdmin = role === 'admin';
  const fab = $('fab-new-task');
  if (fab) fab.classList.toggle('hidden', !isAdmin);
}

/* ── Init ── */
function init() {
  if (!getToken()) { window.location.href = 'index.html'; return; }
  currentUser = getUser();
  setupTopbar();

  /* Logout */
  $('btn-logout')?.addEventListener('click', () => { clearSession(); window.location.href='index.html'; });

  /* FAB */
  $('fab-new-task')?.addEventListener('click', () => { populateAssignees(); openModal('modal-task'); });

  /* Forms */
  $('form-new-project')?.addEventListener('submit', submitNewProject);
  $('form-add-member')?.addEventListener('submit',  submitAddMember);
  $('form-new-task')?.addEventListener('submit',    submitNewTask);

  /* Load data */
  loadProjects().then(() => loadTasks());
}

init();

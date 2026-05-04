import { api, getToken, getUser, clearSession } from './api.js';

let currentUser = null;
let projects = [];
let tasks = [];
let selectedProjectId = null;

function $(id) {
  return document.getElementById(id);
}

function isOverdue(task) {
  if (!task.deadline || task.status === 'completed') return false;
  return new Date(task.deadline) < new Date();
}

function statusBadgeClass(status) {
  const map = {
    pending: 'bg-amber-100 text-amber-800',
    'in-progress': 'bg-sky-100 text-sky-800',
    completed: 'bg-emerald-100 text-emerald-800',
  };
  return map[status] || 'bg-slate-100 text-slate-700';
}

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

async function loadProjects() {
  projects = await api('/api/projects');
  const list = $('project-list');
  if (!list) return;
  list.innerHTML = '';
  if (!projects.length) {
    list.innerHTML =
      '<p class="text-sm text-slate-500 px-3 py-2">No projects yet. Create one as admin.</p>';
    selectedProjectId = null;
    return;
  }
  const sel = selectedProjectId ? String(selectedProjectId) : '';
  if (!sel || !projects.some((p) => String(p._id) === sel)) {
    selectedProjectId = projects[0]._id;
  }
  const active = String(selectedProjectId);
  for (const p of projects) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `w-full text-left px-3 py-2 rounded-lg text-sm transition ${
      String(p._id) === active
        ? 'bg-indigo-100 text-indigo-900 font-medium'
        : 'hover:bg-slate-100 text-slate-700'
    }`;
    btn.textContent = p.name;
    btn.addEventListener('click', () => {
      selectedProjectId = p._id;
      loadProjects();
      loadTasks();
    });
    list.appendChild(btn);
  }
}

async function loadTasks() {
  const q = selectedProjectId ? `?projectId=${selectedProjectId}` : '';
  tasks = await api(`/api/tasks${q}`);
  renderTasks();
}

function renderTasks() {
  const grid = $('task-grid');
  const empty = $('task-empty');
  if (!grid) return;
  grid.innerHTML = '';
  if (!tasks.length) {
    empty?.classList.remove('hidden');
    return;
  }
  empty?.classList.add('hidden');

  for (const t of tasks) {
    const overdue = isOverdue(t);
    const card = document.createElement('div');
    card.className = `rounded-xl border p-4 shadow-sm bg-white ${
      overdue ? 'border-red-400 ring-1 ring-red-200' : 'border-slate-200'
    }`;

    const assignee = t.assignedTo?.name || '—';
    const projectName = t.projectId?.name || '—';
    const mine =
      currentUser && String(t.assignedTo?._id || t.assignedTo) === String(currentUser.id);
    const isAdmin = currentUser?.role === 'admin';

    const statusSelect =
      !mine && !isAdmin
        ? `<span class="text-sm capitalize px-2 py-1 rounded ${statusBadgeClass(t.status)}">${t.status}</span>`
        : `<select data-task-status="${t._id}" class="text-sm border border-slate-200 rounded-lg px-2 py-1 capitalize ${
            mine || isAdmin ? '' : 'opacity-50'
          }">
            <option value="pending" ${t.status === 'pending' ? 'selected' : ''}>pending</option>
            <option value="in-progress" ${t.status === 'in-progress' ? 'selected' : ''}>in-progress</option>
            <option value="completed" ${t.status === 'completed' ? 'selected' : ''}>completed</option>
          </select>`;

    const deleteBtn =
      isAdmin
        ? `<button type="button" data-delete-task="${t._id}" class="text-sm text-red-600 hover:underline">Delete</button>`
        : '';

    card.innerHTML = `
      <div class="flex justify-between gap-2 items-start mb-2">
        <h3 class="font-semibold text-slate-900">${escapeHtml(t.title)}</h3>
        ${deleteBtn}
      </div>
      <p class="text-sm text-slate-600 mb-3">${escapeHtml(t.description || '')}</p>
      <div class="flex flex-wrap gap-2 text-xs text-slate-500 mb-2">
        <span>Project: ${escapeHtml(projectName)}</span>
        <span>·</span>
        <span>Assignee: ${escapeHtml(assignee)}</span>
        <span>·</span>
        <span class="${overdue ? 'text-red-600 font-medium' : ''}">Due: ${formatDate(t.deadline)}</span>
      </div>
      <div class="flex items-center gap-2">
        <span class="text-xs text-slate-500">Status:</span>
        ${statusSelect}
      </div>
    `;
    grid.appendChild(card);
  }

  grid.querySelectorAll('[data-task-status]').forEach((sel) => {
    sel.addEventListener('change', async (e) => {
      const id = e.target.getAttribute('data-task-status');
      const status = e.target.value;
      const task = tasks.find((x) => x._id === id);
      if (!task) return;
      if (
        currentUser?.role === 'member' &&
        String(task.assignedTo?._id || task.assignedTo) !== String(currentUser.id)
      ) {
        e.target.value = task.status;
        return;
      }
      try {
        await api(`/api/tasks/${id}`, {
          method: 'PUT',
          body: JSON.stringify({ status }),
        });
        await loadTasks();
      } catch (err) {
        alert(err.message);
        e.target.value = task.status;
      }
    });
  });

  grid.querySelectorAll('[data-delete-task]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      const id = e.target.getAttribute('data-delete-task');
      if (!confirm('Delete this task?')) return;
      try {
        await api(`/api/tasks/${id}`, { method: 'DELETE' });
        await loadTasks();
      } catch (err) {
        alert(err.message);
      }
    });
  });
}

function escapeHtml(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

function updateRoleUI() {
  const isAdmin = currentUser?.role === 'admin';
  $('admin-bar')?.classList.toggle('hidden', !isAdmin);
  $('badge-role').textContent = currentUser?.role === 'admin' ? 'Admin' : 'Member';
}

async function submitNewProject(e) {
  e.preventDefault();
  const name = $('project-name').value.trim();
  const description = $('project-desc').value.trim();
  try {
    await api('/api/projects', {
      method: 'POST',
      body: JSON.stringify({ name, description }),
    });
    $('modal-project')?.classList.add('hidden');
    $('form-new-project')?.reset();
    await loadProjects();
    await loadTasks();
  } catch (err) {
    alert(err.message);
  }
}

async function submitAddMember(e) {
  e.preventDefault();
  if (!selectedProjectId) {
    alert('Select a project first');
    return;
  }
  const email = $('member-email').value.trim();
  try {
    await api(`/api/projects/${selectedProjectId}/members`, {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    $('modal-member')?.classList.add('hidden');
    $('form-add-member')?.reset();
    await loadProjects();
  } catch (err) {
    alert(err.message);
  }
}

async function submitNewTask(e) {
  e.preventDefault();
  if (!selectedProjectId) {
    alert('Select a project first');
    return;
  }
  const title = $('task-title').value.trim();
  const description = $('task-description').value.trim();
  const assignedTo = $('task-assignee').value;
  const deadline = $('task-deadline').value;
  try {
    const body = { title, description, assignedTo, projectId: selectedProjectId };
    if (deadline) body.deadline = new Date(deadline).toISOString();
    await api('/api/tasks', { method: 'POST', body: JSON.stringify(body) });
    $('modal-task')?.classList.add('hidden');
    $('form-new-task')?.reset();
    await loadTasks();
  } catch (err) {
    alert(err.message);
  }
}

function populateAssigneeDropdown() {
  const sel = $('task-assignee');
  if (!sel || !selectedProjectId) return;
  const project = projects.find((p) => String(p._id) === String(selectedProjectId));
  sel.innerHTML = '';
  if (!project?.members?.length) return;
  for (const m of project.members) {
    const opt = document.createElement('option');
    opt.value = m._id;
    opt.textContent = `${m.name} (${m.email})`;
    sel.appendChild(opt);
  }
}

function openModalTask() {
  populateAssigneeDropdown();
  $('modal-task')?.classList.remove('hidden');
}

function initModals() {
  $('btn-new-project')?.addEventListener('click', () => $('modal-project')?.classList.remove('hidden'));
  $('btn-add-member')?.addEventListener('click', () => $('modal-member')?.classList.remove('hidden'));
  $('btn-new-task')?.addEventListener('click', openModalTask);

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.closest('.modal')?.classList.add('hidden');
    });
  });

  $('form-new-project')?.addEventListener('submit', submitNewProject);
  $('form-add-member')?.addEventListener('submit', submitAddMember);
  $('form-new-task')?.addEventListener('submit', submitNewTask);
}

function init() {
  if (!getToken()) {
    window.location.href = 'index.html';
    return;
  }
  currentUser = getUser();
  $('user-name').textContent = currentUser?.name || '';
  $('user-email').textContent = currentUser?.email || '';
  updateRoleUI();

  $('btn-logout')?.addEventListener('click', () => {
    clearSession();
    window.location.href = 'index.html';
  });

  initModals();
  loadProjects()
    .then(() => loadTasks())
    .catch((err) => {
      if (err.status === 401) {
        clearSession();
        window.location.href = 'index.html';
        return;
      }
      alert(err.message);
    });
}

init();

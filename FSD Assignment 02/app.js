const taskKey = 'taskdash_tasks_v1';
let tasks = JSON.parse(localStorage.getItem(taskKey) || '[]');
const cardsSection = document.getElementById('cardsSection');
const taskForm = document.getElementById('taskForm');
const editForm = document.getElementById('editForm');
const filterCategory = document.getElementById('filterCategory');
const filterStatus = document.getElementById('filterStatus');
const sortBy = document.getElementById('sortBy');
const searchInput = document.getElementById('searchInput');
const clearFilters = document.getElementById('clearFilters');
const themeToggle = document.getElementById('themeToggle');
const editModal = new bootstrap.Modal(document.getElementById('editModal'));
const saveTasks = () => localStorage.setItem(taskKey, JSON.stringify(tasks));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,6);
const isDueSoon = (dateStr) => {
  if (!dateStr) return false;
  const now = new Date();
  const due = new Date(dateStr);
  const diff = (due - now) / (1000*60*60*24);
  return diff >= 0 && diff <= 3; // due within 3 days
};
const createCardHTML = (task) => {
  const doneClass = task.done ? 'task-done' : '';
  const badge = `<span class="badge-cat me-2">${task.category}</span>`;
  const statusBadge = task.done
    ? `<span class="badge bg-success ms-2">Completed</span>`
    : `<span class="badge bg-warning text-dark ms-2">Pending</span>`;

  const dueText = task.dueDate ? `<div class="small-muted">Due: ${task.dueDate} ${isDueSoon(task.dueDate) ? '<span class="due-soon">• soon</span>' : ''}</div>` : '';

  return `
    <div class="card-task ${doneClass} card-appear" data-id="${task.id}">
      <div class="d-flex justify-content-between align-items-start mb-2">
        <div>
          ${badge}
          <strong>${task.title}</strong>
          ${statusBadge}
        </div>
        <div class="btn-group">
          <button class="btn btn-outline-secondary btn-sm btn-sm-custom btn-edit" data-id="${task.id}" title="Edit"><i class="bi bi-pencil"></i></button>
          <button class="btn btn-outline-success btn-sm btn-sm-custom btn-toggle" data-id="${task.id}" title="Toggle Complete"><i class="bi bi-check2-circle"></i></button>
          <button class="btn btn-outline-danger btn-sm btn-sm-custom btn-delete" data-id="${task.id}" title="Delete"><i class="bi bi-trash"></i></button>
        </div>
      </div>
      <div>${task.description ? `<div class="mb-1 small-muted">${task.description}</div>` : ''}</div>
      ${dueText}
    </div>
  `;
};
const render = () => {
  const q = (searchInput.value || '').toLowerCase();
  let filtered = tasks.filter(t => {
    if (filterCategory.value !== 'all' && filterCategory.value !== '' && t.category !== filterCategory.value) return false;
    if (filterStatus.value === 'pending' && t.done) return false;
    if (filterStatus.value === 'done' && !t.done) return false;
    if (q && !(t.title.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q))) return false;
    return true;
  });
  if (sortBy.value === 'newest') filtered = filtered.sort((a,b) => b.created - a.created);
  if (sortBy.value === 'oldest') filtered = filtered.sort((a,b) => a.created - b.created);
  if (sortBy.value === 'duedate-asc') filtered = filtered.sort((a,b) => new Date(a.dueDate || 0) - new Date(b.dueDate || 0));
  if (sortBy.value === 'duedate-desc') filtered = filtered.sort((a,b) => new Date(b.dueDate || 0) - new Date(a.dueDate || 0));
  cardsSection.innerHTML = '';
  if (filtered.length === 0) {
    cardsSection.innerHTML = `<div class="col-12"><div class="text-center small-muted p-4">No tasks found. Add a task to get started.</div></div>`;
    return;
  }

  filtered.forEach(task => {
    const col = document.createElement('div');
    col.className = 'col-12 col-md-6 col-lg-4';
    col.innerHTML = createCardHTML(task);
    cardsSection.appendChild(col);
  });
  attachCardEvents();
};

/* ---------- Event handlers ---------- */
taskForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const title = document.getElementById('title').value.trim();
  const category = document.getElementById('category').value;
  const dueDate = document.getElementById('dueDate').value;
  if (!title) return;

  const newTask = {
    id: uid(),
    title,
    category,
    dueDate,
    description: '',
    done: false,
    created: Date.now()
  };
  tasks.push(newTask);
  saveTasks();
  taskForm.reset();
  render();
});

const attachCardEvents = () => {
  // Edit
  document.querySelectorAll('.btn-edit').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.id;
      const task = tasks.find(t => t.id === id);
      if (!task) return;
      document.getElementById('editId').value = task.id;
      document.getElementById('editTitle').value = task.title;
      document.getElementById('editCategory').value = task.category;
      document.getElementById('editDueDate').value = task.dueDate || '';
      document.getElementById('editDone').checked = !!task.done;
      editModal.show();
    };
  });

  // Toggle done
  document.querySelectorAll('.btn-toggle').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.id;
      tasks = tasks.map(t => t.id === id ? { ...t, done: !t.done } : t);
      saveTasks();
      render();
    };
  });

  // Delete with fade-out animation
  document.querySelectorAll('.btn-delete').forEach(btn => {
    btn.onclick = (ev) => {
      const id = btn.dataset.id;
      const cardEl = btn.closest('.card-task');
      // animate
      cardEl.classList.add('fade-out');
      setTimeout(() => {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        render();
      }, 450);
    };
  });
};

// Edit form submit
editForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const id = document.getElementById('editId').value;
  const title = document.getElementById('editTitle').value.trim();
  const category = document.getElementById('editCategory').value;
  const dueDate = document.getElementById('editDueDate').value;
  const done = document.getElementById('editDone').checked;

  tasks = tasks.map(t => t.id === id ? { ...t, title, category, dueDate, done } : t);
  saveTasks();
  editModal.hide();
  render();
});

[filterCategory, filterStatus, sortBy, searchInput].forEach(el => {
  el.addEventListener('input', () => render());
});
clearFilters.addEventListener('click', () => {
  filterCategory.value = 'all';
  filterStatus.value = 'all';
  sortBy.value = 'newest';
  searchInput.value = '';
  render();
});
const applyThemeFromStorage = () => {
  const t = localStorage.getItem('taskdash_theme') || 'light';
  if (t === 'dark') document.body.classList.add('dark-theme'), themeToggle.checked = true;
  else document.body.classList.remove('dark-theme'), themeToggle.checked = false;
};
themeToggle.addEventListener('change', () => {
  if (themeToggle.checked) {
    document.body.classList.add('dark-theme');
    localStorage.setItem('taskdash_theme', 'dark');
  } else {
    document.body.classList.remove('dark-theme');
    localStorage.setItem('taskdash_theme', 'light');
  }
});
const init = () => {
  applyThemeFromStorage();
  render();
};
init();
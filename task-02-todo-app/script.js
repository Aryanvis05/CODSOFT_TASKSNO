const STORAGE_KEY = "codsoft_task2_todos_v1";
const THEME_KEY = "codsoft_task2_theme_v1";

const state = {
  tasks: loadTasks(),
  editingId: null,
  search: "",
  status: "all",
  category: "all",
  priority: "all",
};

const els = {
  form: document.getElementById("taskForm"),
  taskInput: document.getElementById("taskInput"),
  categoryInput: document.getElementById("categoryInput"),
  priorityInput: document.getElementById("priorityInput"),
  dueDateInput: document.getElementById("dueDateInput"),
  formError: document.getElementById("formError"),
  searchInput: document.getElementById("searchInput"),
  statusFilter: document.getElementById("statusFilter"),
  categoryFilter: document.getElementById("categoryFilter"),
  priorityFilter: document.getElementById("priorityFilter"),
  taskList: document.getElementById("taskList"),
  emptyState: document.getElementById("emptyState"),
  totalCount: document.getElementById("totalCount"),
  pendingCount: document.getElementById("pendingCount"),
  completedCount: document.getElementById("completedCount"),
  clearCompletedBtn: document.getElementById("clearCompletedBtn"),
  themeToggle: document.getElementById("themeToggle"),
};

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
}

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY) || "light";
  applyTheme(saved);
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(THEME_KEY, theme);
  els.themeToggle.textContent = theme === "dark" ? "Light Mode" : "Dark Mode";
}

function validateTaskTitle(title) {
  const trimmed = title.trim();
  if (!trimmed) return "Please enter a task title.";
  if (trimmed.length < 2) return "Task title must be at least 2 characters.";
  return "";
}

function isOverdue(task) {
  if (!task.dueDate || task.completed) return false;
  const today = new Date().toISOString().split("T")[0];
  return task.dueDate < today;
}

function getFilteredTasks() {
  const q = state.search.trim().toLowerCase();
  return state.tasks.filter((task) => {
    const matchesSearch =
      !q ||
      task.title.toLowerCase().includes(q) ||
      task.category.toLowerCase().includes(q);
    const matchesStatus =
      state.status === "all" ||
      (state.status === "completed" && task.completed) ||
      (state.status === "pending" && !task.completed);
    const matchesCategory =
      state.category === "all" || task.category === state.category;
    const matchesPriority =
      state.priority === "all" || task.priority === state.priority;

    return matchesSearch && matchesStatus && matchesCategory && matchesPriority;
  });
}

function renderStats() {
  const total = state.tasks.length;
  const completed = state.tasks.filter((t) => t.completed).length;
  const pending = total - completed;

  els.totalCount.textContent = total;
  els.pendingCount.textContent = pending;
  els.completedCount.textContent = completed;
}

function renderTasks() {
  renderStats();
  const filtered = getFilteredTasks();
  els.taskList.innerHTML = "";

  els.emptyState.hidden = filtered.length > 0;

  for (const task of filtered) {
    const li = document.createElement("li");
    li.className = `task-item ${task.completed ? "completed" : ""}`;

    const left = document.createElement("div");
    left.className = "task-left";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = task.completed;
    checkbox.ariaLabel = `Mark "${task.title}" as completed`;
    checkbox.addEventListener("change", () => toggleTask(task.id));

    const content = document.createElement("div");
    content.style.flex = "1";
    content.style.minWidth = "0";

    if (state.editingId === task.id) {
      const editInput = document.createElement("input");
      editInput.type = "text";
      editInput.className = "task-edit-input";
      editInput.value = task.title;
      editInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") saveEdit(task.id, editInput.value);
        if (e.key === "Escape") cancelEdit();
      });
      content.appendChild(editInput);
      setTimeout(() => editInput.focus(), 0);
    } else {
      const titleEl = document.createElement("div");
      titleEl.className = "task-title";
      titleEl.textContent = task.title;
      content.appendChild(titleEl);
    }

    const badges = document.createElement("div");
    badges.className = "badges";

    const catBadge = document.createElement("span");
    catBadge.className = "badge";
    catBadge.textContent = task.category;
    badges.appendChild(catBadge);

    const prioBadge = document.createElement("span");
    prioBadge.className = `badge priority-${task.priority.toLowerCase()}`;
    prioBadge.textContent = `${task.priority} Priority`;
    badges.appendChild(prioBadge);

    if (task.dueDate) {
      const dueBadge = document.createElement("span");
      dueBadge.className = `badge ${isOverdue(task) ? "overdue" : ""}`;
      dueBadge.textContent = isOverdue(task)
        ? `Overdue: ${task.dueDate}`
        : `Due: ${task.dueDate}`;
      badges.appendChild(dueBadge);
    }

    content.appendChild(badges);
    left.append(checkbox, content);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    if (state.editingId === task.id) {
      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "icon-btn";
      saveBtn.textContent = "Save";
      saveBtn.addEventListener("click", () => {
        const input = li.querySelector(".task-edit-input");
        saveEdit(task.id, input.value);
      });

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "icon-btn";
      cancelBtn.textContent = "Cancel";
      cancelBtn.addEventListener("click", cancelEdit);

      actions.append(saveBtn, cancelBtn);
    } else {
      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "icon-btn";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => startEdit(task.id));

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "icon-btn delete";
      deleteBtn.textContent = "Delete";
      deleteBtn.addEventListener("click", () => deleteTask(task.id));

      actions.append(editBtn, deleteBtn);
    }

    li.append(left, actions);
    els.taskList.appendChild(li);
  }
}

function addTask(e) {
  e.preventDefault();
  const error = validateTaskTitle(els.taskInput.value);
  els.formError.textContent = error;
  if (error) {
    els.taskInput.focus();
    return;
  }

  const newTask = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    title: els.taskInput.value.trim(),
    category: els.categoryInput.value,
    priority: els.priorityInput.value,
    dueDate: els.dueDateInput.value,
    completed: false,
    createdAt: Date.now(),
  };

  state.tasks.unshift(newTask);
  saveTasks();
  renderTasks();

  els.form.reset();
  els.formError.textContent = "";
}

function toggleTask(id) {
  state.tasks = state.tasks.map((t) =>
    t.id === id ? { ...t, completed: !t.completed } : t
  );
  saveTasks();
  renderTasks();
}

function startEdit(id) {
  state.editingId = id;
  renderTasks();
}

function cancelEdit() {
  state.editingId = null;
  renderTasks();
}

function saveEdit(id, newTitle) {
  const error = validateTaskTitle(newTitle);
  if (error) {
    alert(error);
    return;
  }
  state.tasks = state.tasks.map((t) =>
    t.id === id ? { ...t, title: newTitle.trim() } : t
  );
  state.editingId = null;
  saveTasks();
  renderTasks();
}

function deleteTask(id) {
  state.tasks = state.tasks.filter((t) => t.id !== id);
  if (state.editingId === id) state.editingId = null;
  saveTasks();
  renderTasks();
}

function clearCompleted() {
  state.tasks = state.tasks.filter((t) => !t.completed);
  saveTasks();
  renderTasks();
}

els.form.addEventListener("submit", addTask);
els.taskInput.addEventListener("input", () => {
  if (els.formError.textContent) {
    els.formError.textContent = validateTaskTitle(els.taskInput.value);
  }
});

els.searchInput.addEventListener("input", (e) => {
  state.search = e.target.value;
  renderTasks();
});

els.statusFilter.addEventListener("change", (e) => {
  state.status = e.target.value;
  renderTasks();
});

els.categoryFilter.addEventListener("change", (e) => {
  state.category = e.target.value;
  renderTasks();
});

els.priorityFilter.addEventListener("change", (e) => {
  state.priority = e.target.value;
  renderTasks();
});

els.clearCompletedBtn.addEventListener("click", clearCompleted);

els.themeToggle.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
});

initTheme();
renderTasks();

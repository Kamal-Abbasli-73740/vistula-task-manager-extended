let SUPABASE_URL = "";
let SUPABASE_KEY = "";
let allCategories = [];

// Helper function to attach our API key to every database request
function getHeaders() {
  return {
    "apikey": SUPABASE_KEY,
    "Authorization": `Bearer ${SUPABASE_KEY}`,
    "Content-Type": "application/json",
    "Prefer": "return=representation"
  };
}

// 1. Start the app by reading config.json
async function init() {
  try {
    const response = await fetch("config.json");
    const config = await response.json();
    SUPABASE_URL = config.supabaseUrl;
    SUPABASE_KEY = config.supabaseKey;

    await loadCategories();
    await loadTasks();

    // Connect forms and filter dropdowns to our functions
    document.getElementById("categoryForm").addEventListener("submit", createCategory);
    document.getElementById("taskForm").addEventListener("submit", createTask);
    document.getElementById("filterCategory").addEventListener("change", loadTasks);
    document.getElementById("filterStatus").addEventListener("change", loadTasks);
  } catch (error) {
    console.error("Failed to load config:", error);
    document.getElementById("taskList").textContent = "Error connecting to database.";
  }
}

// 2. GET /categories?select=* -> Fetch all categories and fill dropdowns
async function loadCategories() {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/categories?select=*&order=id.asc`, {
    headers: getHeaders()
  });
  allCategories = await res.json();

  // Display category tags at the top
  const categoryList = document.getElementById("categoryList");
  categoryList.innerHTML = allCategories
    .map(cat => `<span class="tag">${cat.name}</span>`)
    .join("");

  // Fill the "Add New Task" category dropdown
  const taskCategorySelect = document.getElementById("taskCategory");
  taskCategorySelect.innerHTML = `<option value="">Select category...</option>` +
    allCategories.map(cat => `<option value="${cat.id}">${cat.name}</option>`).join("");

  // Fill the "Filter Tasks" category dropdown (while keeping current selection)
  const filterCategorySelect = document.getElementById("filterCategory");
  const currentFilter = filterCategorySelect.value;
  filterCategorySelect.innerHTML = `<option value="all">All Categories</option>` +
    allCategories.map(cat => `<option value="${cat.id}">${cat.name}</option>`).join("");
  filterCategorySelect.value = currentFilter || "all";
}

// 3. POST /categories -> Create a new category
async function createCategory(event) {
  event.preventDefault();
  const input = document.getElementById("categoryName");
  const name = input.value.trim();
  if (!name) return;

  await fetch(`${SUPABASE_URL}/rest/v1/categories`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ name })
  });

  input.value = "";
  await loadCategories();
  await loadTasks();
}

// 4. GET /tasks?select=*,categories(name) + filters -> Fetch and show tasks
async function loadTasks() {
  const categoryFilter = document.getElementById("filterCategory").value;
  const statusFilter = document.getElementById("filterStatus").value;

  // Base REST API endpoint joining tasks with category names
  let url = `${SUPABASE_URL}/rest/v1/tasks?select=*,categories(name)&order=id.asc`;

  // Apply category filter if selected (e.g., &category_id=eq.1)
  if (categoryFilter !== "all") {
    url += `&category_id=eq.${categoryFilter}`;
  }

  // Apply completion status filter if selected (e.g., &completed=eq.false)
  if (statusFilter !== "all") {
    url += `&completed=eq.${statusFilter}`;
  }

  const res = await fetch(url, { headers: getHeaders() });
  const tasks = await res.json();
  renderTasks(tasks);
}

// Display tasks on the screen
function renderTasks(tasks) {
  const taskList = document.getElementById("taskList");

  if (!tasks.length) {
    taskList.innerHTML = "<p>No tasks found.</p>";
    return;
  }

  taskList.innerHTML = tasks.map(task => {
    const categoryName = task.categories ? task.categories.name : "No Category";

    // Dropdown allowing user to change this task's category on the spot
    const categoryOptions = allCategories.map(cat =>
      `<option value="${cat.id}" ${cat.id === task.category_id ? "selected" : ""}>${cat.name}</option>`
    ).join("");

    return `
      <div class="task-item ${task.completed ? "task-done" : ""}">
        <div>
          <strong class="task-title">${task.title}</strong>
          <span class="tag" style="margin-left: 8px;">${categoryName}</span>
          ${task.description ? `<p class="task-desc">${task.description}</p>` : ""}
        </div>
        <div class="task-actions">
          <select onchange="changeTaskCategory(${task.id}, this.value)" title="Change category">
            <option value="">No Category</option>
            ${categoryOptions}
          </select>
          <button class="btn-toggle" onclick="toggleTask(${task.id}, ${task.completed})">
            ${task.completed ? "Undo" : "Done"}
          </button>
          <button class="btn-edit" onclick="editTask(${task.id}, '${escapeQuotes(task.title)}', '${escapeQuotes(task.description || "")}')">
            Edit
          </button>
          <button class="btn-delete" onclick="deleteTask(${task.id})">
            Delete
          </button>
        </div>
      </div>
    `;
  }).join("");
}

// Helper to prevent quotes in text from breaking button clicks
function escapeQuotes(str) {
  return str.replace(/'/g, "\\'").replace(/"/g, "&quot;");
}

// 5. POST /tasks -> Add a new task
async function createTask(event) {
  event.preventDefault();
  const title = document.getElementById("taskTitle").value.trim();
  const description = document.getElementById("taskDesc").value.trim();
  const categoryId = document.getElementById("taskCategory").value;

  if (!title || !categoryId) return;

  await fetch(`${SUPABASE_URL}/rest/v1/tasks`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({
      title,
      description,
      completed: false,
      category_id: Number(categoryId)
    })
  });

  document.getElementById("taskForm").reset();
  await loadTasks();
}

// 6. PATCH /tasks?id=eq.X -> Toggle completed / incomplete
async function toggleTask(id, currentStatus) {
  await fetch(`${SUPABASE_URL}/rest/v1/tasks?id=eq.${id}`, {
    method: "PATCH",
    headers: getHeaders(),
    body: JSON.stringify({ completed: !currentStatus })
  });
  await loadTasks();
}

// 7. PATCH /tasks?id=eq.X -> Change category of an existing task
async function changeTaskCategory(id, newCategoryId) {
  await fetch(`${SUPABASE_URL}/rest/v1/tasks?id=eq.${id}`, {
    method: "PATCH",
    headers: getHeaders(),
    body: JSON.stringify({
      category_id: newCategoryId ? Number(newCategoryId) : null
    })
  });
  await loadTasks();
}

// 8. PATCH /tasks?id=eq.X -> Edit task title and description
async function editTask(id, oldTitle, oldDesc) {
  const newTitle = prompt("Edit task title:", oldTitle);
  if (newTitle === null || !newTitle.trim()) return;

  const newDesc = prompt("Edit description:", oldDesc);
  if (newDesc === null) return;

  await fetch(`${SUPABASE_URL}/rest/v1/tasks?id=eq.${id}`, {
    method: "PATCH",
    headers: getHeaders(),
    body: JSON.stringify({
      title: newTitle.trim(),
      description: newDesc.trim()
    })
  });
  await loadTasks();
}

// 9. DELETE /tasks?id=eq.X -> Delete a task
async function deleteTask(id) {
  await fetch(`${SUPABASE_URL}/rest/v1/tasks?id=eq.${id}`, {
    method: "DELETE",
    headers: getHeaders()
  });
  await loadTasks();
}

init();

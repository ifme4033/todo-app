// ── State ──
let todos = [];
let activeStatus   = 'all';
let activeCategory = 'all';
let editingId      = null;
let searchQuery    = '';

// ── Storage ──
function loadTodos() {
  const raw = localStorage.getItem('todo-list');
  todos = raw ? JSON.parse(raw) : [];
}
function saveTodos() {
  localStorage.setItem('todo-list', JSON.stringify(todos));
}

// ── Helpers ──
function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

const BADGE_CLASS = { '업무': 'badge-work', '개인': 'badge-personal', '공부': 'badge-study' };
const PRI_CLASS   = { '높음': 'pri-high',   '보통': 'pri-mid',        '낮음': 'pri-low' };

function getDueStatus(dueDate) {
  if (!dueDate) return null;
  const today = new Date(); today.setHours(0,0,0,0);
  const due   = new Date(dueDate); due.setHours(0,0,0,0);
  const diff  = Math.round((due - today) / 86400000);
  if (diff < 0)  return { label: '기한 초과', cls: 'due-overdue' };
  if (diff === 0) return { label: '오늘',     cls: 'due-today' };
  if (diff === 1) return { label: '내일',     cls: 'due-tomorrow' };
  return { label: dueDate, cls: 'due-future' };
}

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

// ── CRUD ──
function addTodo() {
  const input    = document.getElementById('todo-input');
  const catSel   = document.getElementById('category-select');
  const priSel   = document.getElementById('priority-select');
  const dateSel  = document.getElementById('due-date-input');
  const text = input.value.trim();
  if (!text) { input.focus(); return; }

  todos.unshift({
    id:        String(Date.now()),
    text,
    category:  catSel.value,
    priority:  priSel.value,
    dueDate:   dateSel.value || null,
    completed: false,
    createdAt: new Date().toISOString(),
  });

  saveTodos();
  input.value = '';
  dateSel.value = '';
  input.focus();
  render();
}

function deleteTodo(id) {
  todos = todos.filter(t => t.id !== id);
  if (editingId === id) editingId = null;
  saveTodos(); render();
}

function toggleTodo(id) {
  const t = todos.find(t => t.id === id);
  if (!t) return;
  t.completed = !t.completed;
  saveTodos(); render();
}

function clearCompleted() {
  todos = todos.filter(t => !t.completed);
  saveTodos(); render();
}

// ── Edit ──
function startEdit(id) {
  editingId = id; render();
  const inp = document.querySelector('.edit-input');
  if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
}

function confirmEdit(id) {
  const inp  = document.querySelector('.edit-input');
  const cat  = document.querySelector('.edit-select.edit-cat');
  const pri  = document.querySelector('.edit-select.edit-pri');
  const date = document.querySelector('.edit-date');
  if (!inp) return;
  const text = inp.value.trim();
  if (!text) { inp.focus(); return; }
  const t = todos.find(t => t.id === id);
  if (t) { t.text = text; t.category = cat.value; t.priority = pri.value; t.dueDate = date.value || null; }
  editingId = null;
  saveTodos(); render();
}

function cancelEdit() { editingId = null; render(); }

// ── Filter + Search ──
function getFiltered() {
  const q = searchQuery.toLowerCase();
  return todos.filter(t => {
    const statusOk =
      activeStatus === 'all' ||
      (activeStatus === 'active'    && !t.completed) ||
      (activeStatus === 'completed' &&  t.completed);
    const catOk  = activeCategory === 'all' || t.category === activeCategory;
    const searchOk = !q || t.text.toLowerCase().includes(q) || t.category.includes(q);
    return statusOk && catOk && searchOk;
  });
}

// ── Render ──
function renderStats() {
  const total  = todos.length;
  const done   = todos.filter(t => t.completed).length;
  const active = total - done;
  document.getElementById('stat-total').textContent  = total;
  document.getElementById('stat-active').textContent = active;
  document.getElementById('stat-done').textContent   = done;
}

function renderProgress() {
  const total = todos.length;
  const done  = todos.filter(t => t.completed).length;
  const pct   = total === 0 ? 0 : Math.round((done / total) * 100);
  document.getElementById('progress-fill').style.width = `${pct}%`;
  document.getElementById('progress-text').textContent =
    total === 0 ? '할 일 없음' : `${pct}%  (${done} / ${total})`;
}

function renderFilterBtns() {
  document.querySelectorAll('.status-btn').forEach(b =>
    b.classList.toggle('active', b.dataset.status === activeStatus));
  document.querySelectorAll('.category-btn').forEach(b =>
    b.classList.toggle('active', b.dataset.category === activeCategory));
}

function buildItem(todo) {
  const pri      = todo.priority || '보통';
  const due      = getDueStatus(todo.dueDate);
  const badgeCls = BADGE_CLASS[todo.category] || '';
  const priCls   = PRI_CLASS[pri] || 'pri-mid';

  if (todo.id === editingId) {
    return `
      <li class="todo-item editing" data-id="${todo.id}" data-priority="${escapeHtml(pri)}">
        <div class="edit-form">
          <input class="edit-input" type="text" value="${escapeHtml(todo.text)}">
          <div class="edit-controls">
            <select class="edit-select edit-cat">
              <option value="업무"  ${todo.category==='업무' ?'selected':''}>업무</option>
              <option value="개인"  ${todo.category==='개인' ?'selected':''}>개인</option>
              <option value="공부"  ${todo.category==='공부' ?'selected':''}>공부</option>
            </select>
            <select class="edit-select edit-pri">
              <option value="높음" ${pri==='높음'?'selected':''}>높음</option>
              <option value="보통" ${pri==='보통'?'selected':''}>보통</option>
              <option value="낮음" ${pri==='낮음'?'selected':''}>낮음</option>
            </select>
            <input class="edit-date" type="date" value="${todo.dueDate||''}">
            <div class="edit-actions">
              <button class="act-btn confirm-btn">확인</button>
              <button class="act-btn cancel-btn">취소</button>
            </div>
          </div>
        </div>
      </li>`;
  }

  const dueHTML = due
    ? `<span class="due-badge ${due.cls}">${escapeHtml(due.label)}</span>`
    : '';

  return `
    <li class="todo-item ${todo.completed?'completed':''}" data-id="${todo.id}" data-priority="${escapeHtml(pri)}">
      <input class="todo-check" type="checkbox" ${todo.completed?'checked':''}>
      <div class="todo-body">
        <span class="todo-text">${escapeHtml(todo.text)}</span>
        <div class="todo-meta">
          <span class="badge ${badgeCls}">${escapeHtml(todo.category)}</span>
          <span class="pri-badge ${priCls}">${escapeHtml(pri)}</span>
          ${dueHTML}
        </div>
      </div>
      <div class="todo-actions">
        <button class="act-btn edit-btn">수정</button>
        <button class="act-btn delete-btn">삭제</button>
      </div>
    </li>`;
}

function render() {
  renderStats();
  renderProgress();
  renderFilterBtns();
  const list     = document.getElementById('todo-list');
  const filtered = getFiltered();
  if (!filtered.length) {
    list.innerHTML = '<li class="empty-state">표시할 할 일이 없습니다.</li>';
    return;
  }
  list.innerHTML = filtered.map(buildItem).join('');
}

// ── Events ──
document.getElementById('add-btn').addEventListener('click', addTodo);

document.getElementById('todo-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') addTodo();
});

document.getElementById('search-input').addEventListener('input', e => {
  searchQuery = e.target.value;
  render();
});

// Event delegation
document.getElementById('todo-list').addEventListener('click', e => {
  const li = e.target.closest('[data-id]');
  if (!li) return;
  const id = li.dataset.id;
  if (e.target.classList.contains('todo-check'))    toggleTodo(id);
  else if (e.target.classList.contains('edit-btn'))    startEdit(id);
  else if (e.target.classList.contains('delete-btn'))  deleteTodo(id);
  else if (e.target.classList.contains('confirm-btn')) confirmEdit(id);
  else if (e.target.classList.contains('cancel-btn'))  cancelEdit();
});

document.getElementById('todo-list').addEventListener('keydown', e => {
  if (!editingId) return;
  if (e.target.classList.contains('edit-input')) {
    if (e.key === 'Enter')  { e.preventDefault(); confirmEdit(editingId); }
    if (e.key === 'Escape') cancelEdit();
  }
});

document.querySelectorAll('.status-btn').forEach(b =>
  b.addEventListener('click', () => { activeStatus = b.dataset.status; render(); }));

document.querySelectorAll('.category-btn').forEach(b =>
  b.addEventListener('click', () => { activeCategory = b.dataset.category; render(); }));

document.getElementById('clear-completed-btn').addEventListener('click', clearCompleted);

// ── Theme toggle ──
const html = document.documentElement;

function applyTheme(theme) {
  html.setAttribute('data-theme', theme);
  localStorage.setItem('theme', theme);
  document.getElementById('icon-moon').style.display = theme === 'dark'  ? 'block' : 'none';
  document.getElementById('icon-sun').style.display  = theme === 'light' ? 'block' : 'none';
}

document.getElementById('theme-toggle').addEventListener('click', () => {
  applyTheme(html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
});

// ── Init ──
const savedTheme = localStorage.getItem('theme') || 'dark';
applyTheme(savedTheme);

document.getElementById('today-date').textContent =
  new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' });

document.getElementById('due-date-input').min = todayISO();

loadTodos();
render();

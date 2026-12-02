const api = window.checkpad;
let state = { notes: [], checklists: [] };
let activeNoteId = null;

const $ = (id) => document.getElementById(id);

function updateStats() {
  const text = $('note-editor').value;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const mins = Math.max(1, Math.ceil(words / 200));
  $('word-stats').textContent = `${words} words · ${text.length} chars · ${mins} min read`;
}

function renderMarkdown(md) {
  return md
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/^### (.*)$/gm, '<h3>$1</h3>')
    .replace(/^## (.*)$/gm, '<h2>$1</h2>')
    .replace(/^# (.*)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br/>');
}

function renderNotes() {
  const list = $('note-list');
  list.innerHTML = '';
  for (const n of state.notes) {
    const li = document.createElement('li');
    li.className = n.id === activeNoteId ? 'active' : '';
    li.textContent = (n.encrypted ? '🔒 ' : '') + (n.title || 'Untitled');
    li.onclick = () => selectNote(n.id);
    list.appendChild(li);
  }
}

function renderTasks() {
  const list = $('task-list');
  list.innerHTML = '';
  const doneCount = state.checklists.filter((t) => t.done).length;
  $('task-progress').textContent = `${doneCount}/${state.checklists.length}`;
  for (const t of state.checklists) {
    const li = document.createElement('li');
    li.className = t.done ? 'done' : '';
    const span = document.createElement('span');
    span.textContent = `[${t.priority[0]}] ${t.text}`;
    span.onclick = async () => {
      state.checklists = await api.toggleTask(t.id);
      renderTasks();
    };
    const del = document.createElement('button');
    del.className = 'btn danger';
    del.textContent = '×';
    del.onclick = async () => {
      state.checklists = await api.deleteTask(t.id);
      renderTasks();
    };
    li.append(span, del);
    list.appendChild(li);
  }
}

function selectNote(id) {
  activeNoteId = id;
  const note = state.notes.find((n) => n.id === id);
  $('note-title').value = note?.title || '';
  $('note-editor').value = note?.encrypted ? '[Encrypted — click Lock to decrypt]' : (note?.content || '');
  $('note-preview').innerHTML = renderMarkdown($('note-editor').value);
  updateStats();
  renderNotes();
}

let saveTimer;
function scheduleSave() {
  $('save-status').textContent = 'Saving...';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    const saved = await api.upsertNote({
      id: activeNoteId,
      title: $('note-title').value || 'Untitled',
      content: $('note-editor').value,
    });
    activeNoteId = saved.id;
    state = await api.getData();
    renderNotes();
    $('save-status').textContent = 'Saved locally';
  }, 300);
}

$('new-note-btn').onclick = async () => {
  const note = await api.upsertNote({ title: 'Untitled', content: '' });
  state = await api.getData();
  selectNote(note.id);
};

$('delete-note-btn').onclick = async () => {
  if (!activeNoteId) return;
  state.notes = await api.deleteNote(activeNoteId);
  activeNoteId = state.notes[0]?.id || null;
  selectNote(activeNoteId);
};

$('add-task-btn').onclick = async () => {
  const text = $('task-input').value.trim();
  if (!text) return;
  $('task-input').value = '';
  state.checklists = await api.addTask({ text, priority: $('task-priority').value });
  renderTasks();
};

$('preview-btn').onclick = () => {
  $('note-preview').classList.toggle('hidden');
  $('note-preview').innerHTML = renderMarkdown($('note-editor').value);
};

$('zen-btn').onclick = () => document.querySelector('.app-shell').classList.toggle('zen');
$('theme-select').onchange = (e) => document.documentElement.setAttribute('data-theme', e.target.value);

$('lock-btn').onclick = async () => {
  const note = state.notes.find((n) => n.id === activeNoteId);
  if (!note) return;
  const password = window.prompt(note.encrypted ? 'Enter password to decrypt:' : 'Set password to encrypt:');
  if (!password) return;
  if (note.encrypted) {
    try {
      const plain = await api.decrypt(note.encrypted, password);
      await api.upsertNote({ id: note.id, title: note.title, content: plain, encrypted: null });
    } catch {
      window.alert('Invalid password');
      return;
    }
  } else {
    const encrypted = await api.encrypt($('note-editor').value, password);
    await api.upsertNote({ id: note.id, title: note.title, content: '', encrypted });
  }
  state = await api.getData();
  selectNote(note.id);
};

$('note-title').oninput = scheduleSave;
$('note-editor').oninput = () => {
  updateStats();
  if (!$('note-preview').classList.contains('hidden')) {
    $('note-preview').innerHTML = renderMarkdown($('note-editor').value);
  }
  scheduleSave();
};

window.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    $('zen-btn').click();
  }
});

(async () => {
  state = await api.getData();
  if (state.notes.length === 0) {
    const welcome = await api.upsertNote({ title: 'Welcome to Checkpad', content: '# Checkpad v2.0\n\nLocal-first notes, checklists, and **AES-256-GCM** encryption.' });
    state = await api.getData();
    activeNoteId = welcome.id;
  } else {
    activeNoteId = state.notes[0].id;
  }
  selectNote(activeNoteId);
  renderTasks();
})();

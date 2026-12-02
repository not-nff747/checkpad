import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const PRIORITY_RANK = { Urgent: 0, High: 1, Medium: 2, Low: 3 };

/**
 * Local JSON store for notes and checklists.
 */
export class CheckpadStore {
  constructor(dataDir) {
    this.filePath = path.join(dataDir, 'checkpad-data.json');
    this.data = { notes: [], checklists: [] };
  }

  async load() {
    try {
      const raw = await fs.readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(raw);
      this.data.notes = Array.isArray(parsed.notes) ? parsed.notes : [];
      this.data.checklists = Array.isArray(parsed.checklists) ? parsed.checklists : [];
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
      await this.save();
    }
    return this.data;
  }

  async save() {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    await fs.writeFile(this.filePath, JSON.stringify(this.data, null, 2), 'utf8');
  }

  upsertNote({ id, title = 'Untitled', content = '', encrypted = null }) {
    const now = new Date().toISOString();
    if (id) {
      const idx = this.data.notes.findIndex((n) => n.id === id);
      if (idx !== -1) {
        this.data.notes[idx] = { ...this.data.notes[idx], title, content, encrypted, updatedAt: now };
        return this.data.notes[idx];
      }
    }
    const note = { id: crypto.randomUUID(), title, content, encrypted, createdAt: now, updatedAt: now };
    this.data.notes.unshift(note);
    return note;
  }

  deleteNote(id) {
    this.data.notes = this.data.notes.filter((n) => n.id !== id);
  }

  addTask({ text, priority = 'Medium', dueDate = null }) {
    const task = {
      id: crypto.randomUUID(),
      text,
      priority: PRIORITY_RANK[priority] !== undefined ? priority : 'Medium',
      dueDate,
      done: false,
      createdAt: new Date().toISOString(),
    };
    this.data.checklists.push(task);
    return this.sortTasks();
  }

  toggleTask(id) {
    const task = this.data.checklists.find((t) => t.id === id);
    if (task) task.done = !task.done;
    return this.sortTasks();
  }

  deleteTask(id) {
    this.data.checklists = this.data.checklists.filter((t) => t.id !== id);
    return this.sortTasks();
  }

  sortTasks() {
    this.data.checklists.sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return (PRIORITY_RANK[a.priority] ?? 2) - (PRIORITY_RANK[b.priority] ?? 2);
    });
    return this.data.checklists;
  }
}

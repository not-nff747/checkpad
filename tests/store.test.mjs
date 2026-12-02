import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';
import { CheckpadStore } from '../src/store.js';

test('CheckpadStore persists notes and sorts checklists by priority', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'checkpad-test-'));
  try {
    const store = new CheckpadStore(tmpDir);
    await store.load();

    const note = store.upsertNote({ title: 'Spec', content: '# Hello' });
    assert.ok(note.id);
    store.upsertNote({ id: note.id, title: 'Spec v2', content: '# Updated' });
    assert.equal(store.data.notes.length, 1);
    assert.equal(store.data.notes[0].title, 'Spec v2');

    store.addTask({ text: 'Low item', priority: 'Low' });
    store.addTask({ text: 'Urgent item', priority: 'Urgent' });
    assert.equal(store.data.checklists[0].priority, 'Urgent');

    await store.save();
    const reloaded = new CheckpadStore(tmpDir);
    await reloaded.load();
    assert.equal(reloaded.data.notes[0].content, '# Updated');
    assert.equal(reloaded.data.checklists.length, 2);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

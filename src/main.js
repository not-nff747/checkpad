import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CheckpadStore } from './store.js';
import { encryptNote, decryptNote } from './crypto.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let store;

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 780,
    minWidth: 800,
    minHeight: 560,
    backgroundColor: '#0b0e14',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

app.whenReady().then(async () => {
  store = new CheckpadStore(app.getPath('userData'));
  await store.load();

  ipcMain.handle('store:get', () => store.data);
  ipcMain.handle('note:upsert', async (_, payload) => {
    const note = store.upsertNote(payload);
    await store.save();
    return note;
  });
  ipcMain.handle('note:delete', async (_, id) => {
    store.deleteNote(id);
    await store.save();
    return store.data.notes;
  });
  ipcMain.handle('task:add', async (_, payload) => {
    const tasks = store.addTask(payload);
    await store.save();
    return tasks;
  });
  ipcMain.handle('task:toggle', async (_, id) => {
    const tasks = store.toggleTask(id);
    await store.save();
    return tasks;
  });
  ipcMain.handle('task:delete', async (_, id) => {
    const tasks = store.deleteTask(id);
    await store.save();
    return tasks;
  });
  ipcMain.handle('crypto:encrypt', (_, { text, password }) => encryptNote(text, password));
  ipcMain.handle('crypto:decrypt', (_, { payload, password }) => decryptNote(payload, password));

  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

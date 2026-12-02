import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('checkpad', {
  getData: () => ipcRenderer.invoke('store:get'),
  upsertNote: (payload) => ipcRenderer.invoke('note:upsert', payload),
  deleteNote: (id) => ipcRenderer.invoke('note:delete', id),
  addTask: (payload) => ipcRenderer.invoke('task:add', payload),
  toggleTask: (id) => ipcRenderer.invoke('task:toggle', id),
  deleteTask: (id) => ipcRenderer.invoke('task:delete', id),
  encrypt: (text, password) => ipcRenderer.invoke('crypto:encrypt', { text, password }),
  decrypt: (payload, password) => ipcRenderer.invoke('crypto:decrypt', { payload, password }),
});

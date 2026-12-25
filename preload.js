// 画面から使える機能は「更新」だけに限る
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('avUpdate', { run: () => ipcRenderer.invoke('av-update') });

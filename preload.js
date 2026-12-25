// 画面から使える機能は、ここに並べたものだけに限る
const { contextBridge, ipcRenderer, webUtils } = require('electron');
contextBridge.exposeInMainWorld('avUpdate', {
  run: () => ipcRenderer.invoke('av-update'),
  check: () => ipcRenderer.invoke('av-update-check'),
});
contextBridge.exposeInMainWorld('avApp', {
  autoBackup: (json, beforeRestore) => ipcRenderer.invoke('av-auto-backup', json, beforeRestore),
  pickBackup: () => ipcRenderer.invoke('av-pick-backup'),
  openBackups: () => ipcRenderer.invoke('av-open-backups'),
  cacheImages: urls => ipcRenderer.send('av-cache-images', urls),
  filePath: file => webUtils.getPathForFile(file),
});

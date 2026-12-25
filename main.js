// Electron の起動ファイル。ウィンドウを開き、最初に home.html（HOME画面）を表示する。
const { app, BrowserWindow, shell } = require('electron');
const path = require('path');
require('./updater'); // 右上の「更新」ボタンの処理

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    title: 'アダルトデータベース',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.loadFile(path.join(__dirname, 'home.html'));

  // 作品リンク(target="_blank")は、アプリの中ではなく普段のブラウザで開く
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

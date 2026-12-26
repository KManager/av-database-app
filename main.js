// Electron の起動ファイル。ウィンドウを開き、最初に home.html（HOME画面）を表示する。
const { app, BrowserWindow, nativeImage, screen, shell } = require('electron');
const fs = require('fs');
const path = require('path');
require('./updater'); // 右上の「更新」ボタンの処理
require('./images');  // 画像をパソコンに保存する
require('./store');   // 自動の控え
const tools = require('./tools'); // 画像の取り込み・点検・パスワード

const stateFile = () => path.join(app.getPath('userData'), 'window.json');

// 前回の大きさと位置。画面の外になる場合は使わない
function lastBounds() {
  try {
    const s = JSON.parse(fs.readFileSync(stateFile(), 'utf8'));
    const b = s.bounds;
    const visible = screen.getAllDisplays().some(({ workArea: a }) =>
      b.x < a.x + a.width - 100 && b.x + b.width > a.x + 100 && b.y >= a.y - 10 && b.y < a.y + a.height - 100);
    return visible ? s : { bounds: { width: b.width, height: b.height }, max: s.max };
  } catch { return { bounds: { width: 1280, height: 860 } }; }
}

function createWindow() {
  const last = lastBounds();
  const win = new BrowserWindow({
    ...last.bounds,
    title: 'アダルトデータベース',
    icon: nativeImage.createFromDataURL(require('./app-icon')),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  if (last.max) win.maximize();
  win.on('close', () => {
    try { fs.writeFileSync(stateFile(), JSON.stringify({ bounds: win.getNormalBounds(), max: win.isMaximized() })); } catch { /* 次回は標準の大きさ */ }
  });

  const page = tools.startPage();
  win.setMenuBarVisibility(false); // 上の「File Edit …」の行は出さない（拡大縮小などのキー操作は残る）
  if (page === 'lock.html') win.removeMenu();
  win.loadFile(path.join(__dirname, page));

  // F9 を押すと、すぐに画面を隠す（最小化）
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F9') { event.preventDefault(); win.minimize(); }
  });

  // 作品リンクは普段のブラウザで開く。開くのはネットのアドレス(http/https)だけ
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  // アプリの画面がアプリ以外のページに切り替わらないようにする
  win.webContents.on('will-navigate', (event, url) => {
    if (tools.isLocked() || !url.startsWith('file:')) event.preventDefault();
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

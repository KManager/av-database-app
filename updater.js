// ネット上の最新版(release/latest.json)を取得して、アプリのファイルを入れ替える
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const { app, dialog, ipcMain, net, session, BrowserWindow } = require('electron');
const { pathToFileURL } = require('url');

const UPDATE_URL = 'https://raw.githubusercontent.com/KManager/av-database-app/main/release/latest.json';
const MAX_SIZE = 10 * 1024 * 1024;
const APP_DIR = __dirname;
const BACKUP_DIR = path.join(APP_DIR, '..', 'app-backup');
const NAME_OK = /^[A-Za-z0-9_-]+\.(html|css|js|json|svg)$/;
const REQUIRED = ['main.js', 'preload.js', 'updater.js', 'update-ui.js', 'package.json', 'version.json', 'home.html', 'images.js', 'store.js', 'app-icon.js', 'common.js', 'tools.js', 'extras.js', 'lock.html', 'trash.html', 'check.html', 'ui.js', 'settings.html', 'quickadd.js'];

const currentVersion = () => {
  try { return JSON.parse(fs.readFileSync(path.join(APP_DIR, 'version.json'), 'utf8')).version || 0; }
  catch { return 0; }
};

// 中身が壊れていないかを確かめる。問題があれば例外にする
function readUpdate(text) {
  const data = JSON.parse(text);
  if (data.app !== 'av-database' || !Number.isInteger(data.version) || !data.files) throw new Error('このアプリの更新ファイルではありません');
  const files = {};
  for (const [name, f] of Object.entries(data.files)) {
    if (!NAME_OK.test(name)) throw new Error('使えないファイル名があります: ' + name);
    const buf = Buffer.from(f.data, 'base64');
    if (crypto.createHash('sha256').update(buf).digest('hex') !== f.sha256) throw new Error('ファイルが壊れています: ' + name);
    if (name.endsWith('.js')) new vm.Script(buf.toString('utf8'), { filename: name });
    if (name.endsWith('.json')) JSON.parse(buf.toString('utf8'));
    files[name] = buf;
  }
  for (const name of REQUIRED) if (!files[name]) throw new Error('必要なファイルが足りません: ' + name);
  return { version: data.version, files };
}

async function download() {
  let text;
  try {
    const res = await net.fetch(UPDATE_URL + '?t=' + Date.now(), { signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    text = await res.text();
  } catch (e) {
    throw new Error('最新版を取得できませんでした。インターネットの接続を確認してください。(' + e.message + ')');
  }
  if (text.length > MAX_SIZE) throw new Error('更新データが大きすぎます');
  return readUpdate(text);
}

// 入れ替え前に控えを取り、失敗したら元に戻す
function install(update) {
  fs.rmSync(BACKUP_DIR, { recursive: true, force: true });
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const added = [], saved = [];
  try {
    for (const name of Object.keys(update.files)) {
      const target = path.join(APP_DIR, name);
      if (fs.existsSync(target)) { fs.copyFileSync(target, path.join(BACKUP_DIR, name)); saved.push(name); }
      else added.push(name);
    }
    for (const [name, buf] of Object.entries(update.files)) fs.writeFileSync(path.join(APP_DIR, name), buf);
  } catch (e) {
    for (const name of saved) fs.copyFileSync(path.join(BACKUP_DIR, name), path.join(APP_DIR, name));
    for (const name of added) fs.rmSync(path.join(APP_DIR, name), { force: true });
    throw e;
  }
}

async function runUpdate(win) {
  const now = currentVersion();
  const update = await download();
  if (update.version <= now) {
    await dialog.showMessageBox(win, { type: 'info', title: '更新', message: '最新版です。', detail: '今のバージョン: ' + now });
    return;
  }
  install(update);
  await dialog.showMessageBox(win, { type: 'info', title: '更新', message: `バージョン ${update.version} に更新しました。アプリを開き直します。` });
  session.defaultSession.flushStorageData(); // 登録した内容を書き込んでから終了する
  app.relaunch();
  app.quit();
}

ipcMain.handle('av-update-check', async () => {
  try { return (await download()).version > currentVersion(); }
  catch { return false; }
});

let busy = false;
ipcMain.handle('av-update', async (event) => {
  // アプリ自身の画面からの操作だけを受け付ける
  if (!event.senderFrame.url.startsWith(pathToFileURL(APP_DIR).href + '/') || busy) return;
  busy = true;
  const win = BrowserWindow.fromWebContents(event.sender);
  try { await runUpdate(win); }
  catch (e) { await dialog.showMessageBox(win, { type: 'error', title: '更新', message: '更新できませんでした。今の状態のまま使えます。', detail: String(e.message || e) }); }
  finally { busy = false; }
});

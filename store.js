// パソコン内の控え（自動バックアップ）の保存と読み込み
const fs = require('fs');
const path = require('path');
const { app, dialog, ipcMain, shell, BrowserWindow } = require('electron');

const KEEP = 30;
const dir = () => path.join(app.getPath('userData'), 'backups');
const count = json => {
  try { return Object.values(JSON.parse(json).data).reduce((n, v) => n + (Array.isArray(v) ? v.length : 0), 0); }
  catch { return 0; }
};
const stamp = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 19).replace(/:/g, '-');

ipcMain.handle('av-auto-backup', (event, json, beforeRestore) => {
  if (typeof json !== 'string' || json.length > 50 * 1024 * 1024 || !count(json)) return false;
  fs.mkdirSync(dir(), { recursive: true });
  let file = path.join(dir(), `auto-${stamp().slice(0, 10)}.json`);
  if (beforeRestore) file = path.join(dir(), `before-restore-${stamp()}.json`);
  // 同じ日の控えより件数が減っていたら、前の控えは残して別の名前で保存する
  else if (fs.existsSync(file) && count(fs.readFileSync(file, 'utf8')) > count(json)) fs.renameSync(file, file.replace('.json', `-${stamp().slice(11)}.json`));
  fs.writeFileSync(file, json);
  const olds = fs.readdirSync(dir()).filter(n => n.endsWith('.json'))
    .map(n => ({ n, t: fs.statSync(path.join(dir(), n)).mtimeMs })).sort((a, b) => b.t - a.t).slice(KEEP);
  for (const o of olds) fs.rmSync(path.join(dir(), o.n), { force: true });
  return true;
});

ipcMain.handle('av-pick-backup', async event => {
  fs.mkdirSync(dir(), { recursive: true });
  const picked = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
    title: '復元する控えを選ぶ', defaultPath: dir(), properties: ['openFile'], filters: [{ name: 'バックアップ', extensions: ['json'] }],
  });
  return picked.canceled ? null : fs.readFileSync(picked.filePaths[0], 'utf8');
});

ipcMain.handle('av-open-backups', () => { fs.mkdirSync(dir(), { recursive: true }); return shell.openPath(dir()); });

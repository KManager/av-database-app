// 画像の取り込み・リンク点検・起動時のパスワード
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { app, ipcMain, net, BrowserWindow } = require('electron');
const { pathToFileURL, fileURLToPath } = require('url');

// ── ドロップ・貼り付けした画像をアプリ内に保存する ──
function imageExt(b) {
  if (b.length < 12) return null;
  if (b[0] === 0x89 && b.toString('ascii', 1, 4) === 'PNG') return 'png';
  if (b[0] === 0xff && b[1] === 0xd8) return 'jpg';
  if (b.toString('ascii', 0, 4) === 'GIF8') return 'gif';
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (b.toString('ascii', 0, 2) === 'BM') return 'bmp';
  return null;
}
ipcMain.handle('av-save-image', (event, data) => {
  const buf = Buffer.from(data);
  const ext = buf.length <= 30 * 1024 * 1024 && imageExt(buf);
  if (!ext) return null;
  const dir = path.join(app.getPath('userData'), 'pictures');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, crypto.createHash('sha256').update(buf).digest('hex').slice(0, 32) + '.' + ext);
  fs.writeFileSync(file, buf);
  return pathToFileURL(file).href;
});

// ── リンク切れ・画像切れの点検 ── 'ok' / 'broken' / 'unknown'
async function check(url) {
  try {
    if (/^file:/i.test(url)) return fs.existsSync(fileURLToPath(url)) ? 'ok' : 'broken';
    if (!/^https?:\/\//i.test(url)) return 'unknown';
    let res = await net.fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(15000) });
    if (!res.ok) {
      res = await net.fetch(url, { headers: { Range: 'bytes=0-0' }, signal: AbortSignal.timeout(15000) });
      if (res.body) res.body.cancel().catch(() => {});
    }
    if (res.ok) return 'ok';
    return res.status === 404 || res.status === 410 ? 'broken' : 'unknown';
  } catch { return 'unknown'; }
}
ipcMain.handle('av-check-links', (event, urls) => Promise.all((Array.isArray(urls) ? urls.slice(0, 8) : []).map(u => check(String(u)))));

// ── 起動時のパスワード（中身の暗号化ではなく、画面を開けなくする） ──
const lockFile = () => path.join(app.getPath('userData'), 'lock.json');
const hash = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');
let locked = false;
const hasLock = () => fs.existsSync(lockFile());
function verify(pw) {
  if (!hasLock()) return true;
  try {
    const s = JSON.parse(fs.readFileSync(lockFile(), 'utf8'));
    return hash(String(pw), s.salt) === s.hash;
  } catch { return false; }
}
const wait = () => new Promise(r => setTimeout(r, 1000));
ipcMain.handle('av-lock-status', () => ({ set: hasLock(), locked }));
ipcMain.handle('av-unlock', async (event, pw) => {
  if (!verify(pw)) { await wait(); return false; }
  locked = false;
  BrowserWindow.fromWebContents(event.sender).loadFile(path.join(__dirname, 'home.html'));
  return true;
});
ipcMain.handle('av-set-password', async (event, current, next) => {
  if (locked || !verify(current)) { await wait(); return false; }
  if (!next) fs.rmSync(lockFile(), { force: true });
  else {
    const salt = crypto.randomBytes(16).toString('hex');
    fs.writeFileSync(lockFile(), JSON.stringify({ salt, hash: hash(String(next), salt) }));
  }
  return true;
});

module.exports = {
  startPage() { locked = hasLock(); return locked ? 'lock.html' : 'home.html'; },
  isLocked: () => locked,
};

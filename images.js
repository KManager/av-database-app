// 一度表示した画像をパソコンに保存し、次からは保存した方を表示する
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { app, ipcMain, net, protocol, session } = require('electron');

const MAX = 15 * 1024 * 1024;
protocol.registerSchemesAsPrivileged([{ scheme: 'avimg', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

const dir = () => path.join(app.getPath('userData'), 'images');
const base = url => path.join(dir(), crypto.createHash('sha256').update(url).digest('hex'));
const isWeb = url => /^https?:\/\//i.test(url);

function readCache(url) {
  try { return { body: fs.readFileSync(base(url)), type: fs.readFileSync(base(url) + '.type', 'utf8') }; }
  catch { return null; }
}

async function fetchAndSave(url) {
  const res = await net.fetch(url, { signal: AbortSignal.timeout(30000) });
  const type = res.headers.get('content-type') || '';
  if (!res.ok || !type.startsWith('image/')) return null;
  const body = Buffer.from(await res.arrayBuffer());
  if (body.length && body.length <= MAX) {
    fs.mkdirSync(dir(), { recursive: true });
    fs.writeFileSync(base(url), body);
    fs.writeFileSync(base(url) + '.type', type);
  }
  return { body, type };
}

app.whenReady().then(() => {
  protocol.handle('avimg', async request => {
    const url = new URL(request.url).searchParams.get('u') || '';
    if (!isWeb(url)) return new Response('', { status: 400 });
    try {
      const hit = readCache(url) || await fetchAndSave(url);
      if (hit) return new Response(hit.body, { headers: { 'content-type': hit.type } });
    } catch { /* 取得できないときは「読み込めない画像」にする */ }
    return new Response('', { status: 404 });
  });
  session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (details, callback) => {
    callback(details.resourceType === 'image' ? { redirectURL: 'avimg://c/?u=' + encodeURIComponent(details.url) } : {});
  });
});

// 登録済みの画像を、まだ表示していないものも含めて少しずつ保存する
let queue = [], running = false;
const tried = new Set();
ipcMain.on('av-cache-images', async (event, urls) => {
  if (!Array.isArray(urls)) return;
  for (const u of urls) if (typeof u === 'string' && isWeb(u) && !tried.has(u) && !fs.existsSync(base(u))) { tried.add(u); queue.push(u); }
  if (running) return;
  running = true;
  while (queue.length) {
    try { await fetchAndSave(queue.shift()); } catch { /* 次へ */ }
  }
  running = false;
});

// 公開する更新データを作る: node tools/make-update.js （出力先は release/latest.json）
// 先に version.json の数字を1つ増やしておく
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const root = path.join(__dirname, '..');
const { version } = require(path.join(root, 'version.json'));
const files = {};
for (const name of fs.readdirSync(root)) {
  if (!/^[A-Za-z0-9_-]+\.(html|css|js|json|svg)$/.test(name) || name === 'package-lock.json') continue;
  const buf = fs.readFileSync(path.join(root, name));
  files[name] = { sha256: crypto.createHash('sha256').update(buf).digest('hex'), data: buf.toString('base64') };
}
const out = path.join(root, 'release', 'latest.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ app: 'av-database', version, files }));
console.log(out);

// データのバックアップと取り込み(av-data-backup*.json)
(function () {
  const KEYS = [['av_db_v1', 'AV女優'], ['av_multi_db_v1', '複数AV'], ['av_anime_db_v1', 'エロアニメ'], ['av_manga_db_v1', 'エロ漫画'], ['av_image_db_v1', 'エロ画像']];
  const okId = id => typeof id === 'string' && /^[A-Za-z0-9_-]+$/.test(id);
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
  const read = key => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return null; } };

  const readMarks = () => { try { return JSON.parse(localStorage.getItem('av_marks_v1')) || {}; } catch { return {}; } };

  // 同じIDがすでにある項目は、アプリ側を残して追加しない
  function plan(data) {
    return KEYS.map(([key, label]) => {
      const now = read(key);
      if (now === null) throw new Error(label + 'の今のデータが読めないため、中止しました');
      const have = new Set(now.map(x => x.id));
      const add = (Array.isArray(data[key]) ? data[key] : []).filter(x => x && typeof x === 'object' && !have.has(x.id));
      for (const item of add) {
        if (!okId(item.id)) item.id = newId();
        for (const child of [...(item.episodes || []), ...(item.volumes || [])]) if (!okId(child.id)) child.id = newId();
      }
      return { key, label, now, add };
    });
  }

  async function importFile(file) {
    const json = JSON.parse(await file.text());
    if (json.app !== 'av-database-data' || !json.data) throw new Error('書き出したデータのファイルではありません');
    const rows = plan(json.data);
    const memo = String(json.data.image_page_memo || '');
    const nowMemo = localStorage.getItem('image_page_memo') || '';
    const addMemo = memo && !nowMemo.includes(memo);
    if (!rows.some(r => r.add.length) && !addMemo) { alert('追加できる新しいデータはありませんでした。'); return; }
    const summary = rows.map(r => `${r.label}：${r.add.length}件`).join('\n');
    if (!confirm(`次のデータを追加します。\n\n${summary}${addMemo ? '\nメモ：1件' : ''}\n\n今あるデータは消えません。`)) return;
    for (const r of rows) if (r.add.length) localStorage.setItem(r.key, JSON.stringify(r.now.concat(r.add)));
    if (json.data.av_marks_v1) localStorage.setItem('av_marks_v1', JSON.stringify({ ...json.data.av_marks_v1, ...readMarks() }));
    if (addMemo) localStorage.setItem('image_page_memo', nowMemo ? nowMemo + '\n' + memo : memo);
    alert('取り込みました。');
    location.reload();
  }

  // 全データを1つのファイルに保存する（取り込みボタンで戻せる形式）
  function exportData() {
    const data = {};
    for (const [key, label] of KEYS) {
      const v = read(key);
      if (v === null) { alert(label + 'のデータが読めないため、バックアップを中止しました。'); return; }
      data[key] = v;
    }
    data.image_page_memo = localStorage.getItem('image_page_memo') || '';
    data.av_marks_v1 = readMarks();
    const d = new Date(), p = n => String(n).padStart(2, '0');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'av-database-data', data })], { type: 'application/json' }));
    a.download = `av-data-backup-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`;
    a.click();
  }

  // 控えの時点の内容にまるごと戻す（控えに含まれない種類は変えない）
  async function restore() {
    const text = await window.avApp.pickBackup();
    if (text === null) return;
    const json = JSON.parse(text);
    if (json.app !== 'av-database-data' || !json.data) throw new Error('バックアップのファイルではありません');
    const rows = KEYS.filter(([key]) => Array.isArray(json.data[key]));
    if (!rows.length) throw new Error('復元できるデータがありません');
    const summary = rows.map(([key, label]) => `${label}：${(read(key) || []).length}件 → ${json.data[key].length}件`).join('\n');
    if (!confirm(`控えの内容に置き換えます。\n\n${summary}\n\n今の内容は、置き換える前に自動で控えを取ります。`)) return;
    const now = {};
    for (const [key] of KEYS) now[key] = read(key) || [];
    now.image_page_memo = localStorage.getItem('image_page_memo') || '';
    now.av_marks_v1 = readMarks();
    if (rows.some(([key]) => now[key].length) && !await window.avApp.autoBackup(JSON.stringify({ app: 'av-database-data', data: now }), true)) throw new Error('今の内容の控えが取れないため中止しました');
    for (const [key] of rows) {
      const list = json.data[key].filter(x => x && typeof x === 'object');
      for (const item of list) {
        if (!okId(item.id)) item.id = newId();
        for (const child of [...(item.episodes || []), ...(item.volumes || [])]) if (!okId(child.id)) child.id = newId();
      }
      localStorage.setItem(key, JSON.stringify(list));
    }
    if (typeof json.data.image_page_memo === 'string') localStorage.setItem('image_page_memo', json.data.image_page_memo);
    if (json.data.av_marks_v1) localStorage.setItem('av_marks_v1', JSON.stringify(json.data.av_marks_v1));
    alert('復元しました。');
    location.reload();
  }

  const main = document.querySelector('main');
  if (!main) return;
  const input = document.createElement('input');
  input.type = 'file'; input.accept = '.json'; input.id = 'import-file'; input.hidden = true;
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'btn-ghost'; btn.id = 'btn-import';
  btn.textContent = '⬇ データを取り込む';
  btn.style.marginTop = '22px';
  btn.addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    try { await importFile(file); }
    catch (e) { alert('取り込めませんでした。データは変わっていません。\n' + e.message); }
  });
  const save = document.createElement('button');
  save.type = 'button'; save.className = 'btn-ghost'; save.id = 'btn-export';
  save.textContent = '⬆ バックアップ';
  save.style.margin = '22px 10px 0 0';
  save.addEventListener('click', exportData);
  main.append(save, btn, input);
  if (!window.avApp) return;
  const extra = (id, label, fn) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn-ghost'; b.id = id; b.textContent = label;
    b.style.margin = '22px 0 0 10px';
    b.addEventListener('click', fn);
    main.appendChild(b);
  };
  extra('btn-restore', '⟲ 控えから復元', () => restore().catch(e => alert('復元できませんでした。\n' + e.message)));
  extra('btn-backups', '📁 自動の控えを開く', () => window.avApp.openBackups());
  extra('btn-password', '🔒 パスワード設定', () => { location.href = 'lock.html'; });
})();

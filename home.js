// HOMEの全体検索とランダム表示
(function () {
  const SOURCES = [
    ['av_db_v1', 'index.html', 'AV女優'], ['av_multi_db_v1', 'multi.html', '複数AV'],
    ['av_anime_db_v1', 'anime.html', 'アニメ'], ['av_manga_db_v1', 'manga.html', '漫画'],
    ['av_image_db_v1', 'image.html', '画像'],
  ];
  const read = key => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } };
  const all = () => SOURCES.flatMap(([key, page, label]) => read(key).filter(x => x && !x.hidden).map(x => ({ x, page, label })));
  const text = x => [x.name, x.kana, x.title, x.memo, ...[].concat(x.tags || [], x.author || [], x.cv || [], x.maker || [], x.actresses || []),
    ...[...(x.works || []), ...(x.episodes || []), ...(x.volumes || [])].flatMap(w => [w.title, w.code])]
    .map(v => (v && typeof v === 'object' ? v.name : v)).filter(Boolean).join(' ').toLowerCase();

  function link(item) {
    const a = document.createElement('a');
    a.className = 'search-hit';
    a.href = item.page + '?open=' + encodeURIComponent(item.x.id);
    const tag = document.createElement('small');
    tag.textContent = item.label;
    a.append(tag, document.createTextNode(item.x.name || item.x.title || '(無題)'));
    return a;
  }

  const first = list => (list || []).map(v => v.thumb).find(Boolean);
  function card(item) {
    const x = item.x, name = x.name || x.title || '(無題)';
    const a = document.createElement('a');
    a.className = 'thumb-card';
    a.href = item.page + '?open=' + encodeURIComponent(x.id);
    a.title = name;
    const pic = document.createElement('div');
    pic.className = 'pic';
    const src = x.photo || x.thumb || x.src || first(x.episodes) || first(x.volumes) || first(x.works);
    const letter = () => { pic.textContent = Array.from(name)[0]; };
    if (src) { const img = document.createElement('img'); img.loading = 'lazy'; img.alt = ''; img.onerror = letter; img.src = src; pic.appendChild(img); }
    else letter();
    const label = document.createElement('span');
    const tag = document.createElement('small');
    tag.textContent = item.label;
    label.append(tag, document.createTextNode(name));
    a.append(pic, label);
    return a;
  }

  const box = document.getElementById('home-search');
  const out = document.getElementById('home-results');
  box.addEventListener('input', () => {
    const q = box.value.trim().toLowerCase();
    out.textContent = '';
    if (!q) return;
    const hits = all().filter(i => text(i.x).includes(q));
    if (!hits.length) out.textContent = '見つかりません';
    else hits.slice(0, 50).forEach(i => out.appendChild(link(i)));
  });

  const recent = document.getElementById('home-recent');
  const latest = all().filter(i => i.x.addedAt).sort((a, b) => String(b.x.addedAt).localeCompare(String(a.x.addedAt))).slice(0, 8);
  if (!latest.length) recent.textContent = 'まだありません';
  else latest.forEach(i => recent.appendChild(card(i)));

  let marks = {};
  try { marks = JSON.parse(localStorage.getItem('av_marks_v1')) || {}; } catch { /* 印なし */ }
  const favBox = document.getElementById('home-fav');
  const favs = all().filter(i => (marks[i.page.replace('.html', '') + ':' + i.x.id] || {}).fav).slice(0, 16);
  if (!favs.length) favBox.textContent = 'カードの ♡ を押すと、ここに並びます';
  else favs.forEach(i => favBox.appendChild(card(i)));

  document.getElementById('btn-random').addEventListener('click', () => {
    const list = all();
    box.value = '';
    out.textContent = list.length ? '' : 'まだ登録がありません';
    if (list.length) out.appendChild(link(list[Math.floor(Math.random() * list.length)]));
  });
})();

// 画面の操作性: 常時表示のメニュー、右下の＋、カードの表示、詳細の前後移動
(function () {
  const page = location.pathname.split('/').pop().replace('.html', '');
  if (!document.querySelector('.sidebar')) return;
  document.body.classList.add('av-side', 'av-page-' + page);

  const style = document.createElement('style');
  style.textContent = `
@media (min-width: 900px) {
  body.av-side { padding-left: 200px; }
  body.av-side .sidebar { transform: none; transition: none; width: 200px; border-radius: 0; z-index: 90; }
  body.av-side .sidebar-toggle, body.av-side .sidebar-close { display: none; }
  body.av-side .sidebar-overlay { display: none; }
}
.av-fab { position: fixed; right: 22px; bottom: 22px; width: 56px; height: 56px; border-radius: 50%; border: 0; z-index: 85; cursor: pointer;
  background: linear-gradient(120deg, #d4af37, #f0d98a); color: #111; font-size: 28px; line-height: 1; box-shadow: 0 8px 24px rgba(0,0,0,.6); }
.av-fab-menu { position: fixed; right: 22px; bottom: 88px; z-index: 85; display: none; flex-direction: column; gap: 6px; align-items: flex-end; }
.av-fab-menu.show { display: flex; }
.av-fab-menu a { background: var(--surface2); color: var(--text); border-radius: 999px; padding: 9px 16px; box-shadow: var(--shadow); }
.av-side main { padding-bottom: 100px; }
.card-actions, .multi-card-actions, .anime-card-actions, .manga-card-actions, .av-marks button:not(.on), .av-marks select:not(.on) { opacity: 0; transition: opacity .15s; }
[data-av]:hover .card-actions, [data-av]:hover .multi-card-actions, [data-av]:hover .anime-card-actions, [data-av]:hover .manga-card-actions,
[data-av]:focus-within .card-actions, [data-av]:focus-within .multi-card-actions, [data-av]:focus-within .anime-card-actions, [data-av]:focus-within .manga-card-actions,
[data-av]:hover .av-marks > *, [data-av]:focus-within .av-marks > * { opacity: 1; }
[data-initial]::after { content: attr(data-initial); position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  font-size: 44px; font-weight: 700; color: #c9a961; pointer-events: none; }
[data-initial] > span:not([class]) { display: none; }
body.av-page-anime #grid, body.av-page-manga #grid { padding-left: 18px; padding-right: 18px; }
.toolbar .av-bar { margin: 0; }
.av-nav { position: fixed; top: 50%; z-index: 1000; width: 42px; height: 64px; border: 0; border-radius: 14px; background: rgba(0,0,0,.75); color: #d4af37; font-size: 26px; cursor: pointer; display: none; }
.av-nav.show { display: block; }`;
  document.head.appendChild(style);

  // ── 右下の「＋」 ──
  const fab = document.createElement('button');
  fab.type = 'button'; fab.className = 'av-fab'; fab.textContent = '＋'; fab.title = '登録する';
  document.body.appendChild(fab);
  if (['index', 'multi', 'anime', 'manga'].includes(page)) fab.onclick = () => window.openAddModal();
  else if (page === 'image') fab.onclick = () => { const box = document.getElementById('img-urls'); box.scrollIntoView({ block: 'center' }); box.focus(); };
  else {
    const menu = document.createElement('div');
    menu.className = 'av-fab-menu';
    for (const [href, label] of [['index.html?add=1', 'AV女優を登録'], ['multi.html?add=1', '複数AVを登録'], ['anime.html?add=1', 'アニメを登録'], ['manga.html?add=1', '漫画を登録'], ['image.html', '画像を登録']]) {
      const a = document.createElement('a'); a.href = href; a.textContent = label; menu.appendChild(a);
    }
    document.body.appendChild(menu);
    fab.onclick = () => menu.classList.toggle('show');
  }
  const params = new URLSearchParams(location.search);
  if (params.has('add') && typeof window.openAddModal === 'function') window.openAddModal();

  // ── 絞り込みボタンを検索の列へ ──
  const bar = document.querySelector('.av-bar');
  const toolbar = document.querySelector('.toolbar');
  if (bar && toolbar) toolbar.appendChild(bar);

  if (!['index', 'multi', 'anime', 'manga'].includes(page)) return;

  // ── 写真がないカードは頭文字を表示 ──
  function initials() {
    document.querySelectorAll('.card-photo, .multi-card-thumb, .anime-thumb, .manga-thumb').forEach(box => {
      const card = box.closest('.actress-card, .multi-card, .anime-card, .manga-card');
      if (!card) return;
      const name = card.querySelector('.card-name, .multi-card-title, .anime-card-title, .manga-card-title');
      const letter = !box.querySelector('img') && name ? Array.from(name.textContent.trim())[0] : '';
      if (!letter) { box.removeAttribute('data-initial'); return; }
      if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
      if (box.dataset.initial !== letter) box.dataset.initial = letter;
    });
  }
  new MutationObserver(initials).observe(document.body, { childList: true, subtree: true });
  initials();

  // ── 詳細画面で ← → ──
  let current = params.get('open');
  const open = window.openDetail;
  window.openDetail = id => { current = id; open(id); refresh(); };
  const overlay = document.getElementById(page === 'index' || page === 'multi' ? 'modal-overlay' : 'detail-overlay');
  const isDetail = () => overlay.classList.contains('open')
    && (page === 'index' ? !!overlay.querySelector('.detail-col-photo') : page === 'multi' ? !!overlay.querySelector('.multi-detail-title') : true)
    && !document.querySelector('#img-viewer.open');

  function step(d) {
    const ids = [...document.querySelectorAll('[data-av]')].filter(e => e.offsetParent)
      .map(e => ({ id: e.dataset.av, r: e.getBoundingClientRect() }))
      .sort((a, b) => (a.r.top - b.r.top) || (a.r.left - b.r.left)).map(x => x.id);
    const i = ids.indexOf(current);
    if (i < 0 || ids.length < 2) return;
    window.openDetail(ids[(i + d + ids.length) % ids.length]);
  }
  const arrows = [[-1, '‹', 'left', '前へ（←）'], [1, '›', 'right', '次へ（→）']].map(([d, text, side, title]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'av-nav'; b.textContent = text; b.title = title;
    b.style[side] = '10px';
    b.onclick = e => { e.stopPropagation(); step(d); };
    document.body.appendChild(b);
    return b;
  });
  function refresh() { arrows.forEach(b => b.classList.toggle('show', isDetail())); }
  new MutationObserver(refresh).observe(overlay, { attributes: true, childList: true, subtree: true });
  refresh();
  document.addEventListener('keydown', e => {
    if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || !isDetail()) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    e.preventDefault();
    step(e.key === 'ArrowLeft' ? -1 : 1);
  });
})();

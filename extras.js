// お気に入り・評価・あとで見る、重複の警告、画像のドロップと貼り付け、メニューの追加
(function () {
  const page = location.pathname.split('/').pop().replace('.html', '');
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };

  const nav = document.querySelector('.sidebar-nav');
  if (nav) for (const [href, label] of [['trash.html', '🗑 ごみ箱'], ['check.html', '🔍 リンク点検'], ['settings.html', '⚙ 設定']]) {
    const a = document.createElement('a');
    a.href = href; a.className = 'sidebar-link' + (page + '.html' === href ? ' active' : ''); a.textContent = label;
    nav.appendChild(a);
  }

  const style = document.createElement('style');
  style.textContent = `
.actress-card, .multi-card, .manga-card, .anime-card { display: flex; flex-direction: column; }
.av-foot { margin-top: auto; padding: 0 6px 9px; display: flex; flex-direction: column; gap: 6px; cursor: default; }
.av-marks { display: flex; flex-wrap: wrap; gap: 3px; align-items: center; }
.av-marks button, .av-marks select, .av-marks .watched-badge { height: 28px; min-width: 26px; background: var(--surface2); color: var(--text); border: 0; border-radius: 999px; padding: 0 4px; font-size: 12px; cursor: pointer; }
.av-marks .on, .av-marks .watched-badge.on { background: #d4af37; color: #111; }
.av-marks .editing-badge { position: static; }
.av-foot [class$="actions"] { flex-wrap: wrap; justify-content: space-between; border-top: 1px solid rgba(212,175,55,.15); padding-top: 6px; }
.av-foot .card-act-btn { min-height: 28px; }
.av-foot .card-act-btn.del { margin-left: auto; }
.av-bar { display: flex; gap: 8px; margin: 8px 0; flex-wrap: wrap; }
.av-bar .on { background: #d4af37; color: #111; }
body.av-only-fav [data-av]:not([data-fav]), body.av-only-later [data-av]:not([data-later]) { display: none !important; }
.av-warn { color: #e8b84b; font-size: 11px; margin-top: 3px; }`;
  document.head.appendChild(style);

  // ── お気に入り・評価・あとで見る（4つの一覧ページ） ──
  const CARD = { index: '.actress-card', multi: '.multi-card', anime: '.anime-card', manga: '.manga-card' }[page];
  if (CARD) {
    const marks = read('av_marks_v1', {});
    let byRate = false;
    const save = () => localStorage.setItem('av_marks_v1', JSON.stringify(marks));

    function paint(el) {
      const m = marks[page + ':' + el.dataset.av] || {};
      el.toggleAttribute('data-fav', !!m.fav);
      el.toggleAttribute('data-later', !!m.later);
      el.style.order = byRate ? String(-(m.rate || 0)) : '';
      const box = el.querySelector('.av-marks');
      if (!box) return;
      const fav = box.querySelector('[data-mark="fav"]'), later = box.querySelector('[data-mark="later"]'), rate = box.querySelector('select');
      fav.classList.toggle('on', !!m.fav);
      fav.textContent = m.fav ? '♥' : '♡';
      later.classList.toggle('on', !!m.later);
      rate.value = String(m.rate || 0);
      rate.classList.toggle('on', !!m.rate);
    }
    function change(id, field, value) {
      const key = page + ':' + id;
      marks[key] = { ...marks[key], [field]: value };
      save();
      document.querySelectorAll('[data-av="' + CSS.escape(id) + '"]').forEach(paint);
    }
    function decorate() {
      document.querySelectorAll(CARD + ', tr[onclick^="openDetail"]').forEach(el => {
        if (el.dataset.av) return;
        const found = /openDetail\('([^']+)'\)/.exec(el.getAttribute('onclick') || '');
        if (!found) return;
        const id = el.dataset.av = found[1];
        if (el.tagName !== 'TR') {
          // 写真の下に、ボタンの欄を作る（写真には何も重ねない）
          const foot = document.createElement('div');
          foot.className = 'av-foot';
          foot.addEventListener('click', e => e.stopPropagation());
          const box = document.createElement('div');
          box.className = 'av-marks';
          const toggle = (text, title, field) => {
            const b = document.createElement('button');
            b.type = 'button'; b.textContent = text; b.title = title; b.dataset.mark = field;
            b.onclick = () => change(id, field, !(marks[page + ':' + id] || {})[field]);
            box.appendChild(b);
          };
          toggle('♡', 'お気に入り', 'fav');
          toggle('⏱', 'あとで見る', 'later');
          const rate = document.createElement('select');
          rate.title = '評価';
          for (let n = 0; n <= 5; n++) rate.add(new Option(n ? '★' + n : '評価', String(n)));
          rate.onchange = () => change(id, 'rate', Number(rate.value));
          box.appendChild(rate);
          for (const extra of el.querySelectorAll('.watched-badge, .editing-badge')) box.appendChild(extra);
          const seen = box.querySelector('.watched-badge');
          if (seen) seen.textContent = '✓';
          foot.appendChild(box);
          const actions = el.querySelector('.card-actions, .multi-card-actions, .anime-card-actions, .manga-card-actions');
          if (actions) foot.appendChild(actions);
          el.appendChild(foot);
        }
        paint(el);
      });
    }

    const main = document.querySelector('main') || document.body;
    const bar = document.createElement('div');
    bar.className = 'av-bar';
    const filter = (label, cls) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn-ghost btn-sm'; b.textContent = label;
      b.onclick = () => b.classList.toggle('on', document.body.classList.toggle(cls));
      bar.appendChild(b);
    };
    filter('♥ お気に入りだけ', 'av-only-fav');
    filter('⏱ あとで見るだけ', 'av-only-later');
    const sort = document.createElement('button');
    sort.type = 'button'; sort.className = 'btn-ghost btn-sm'; sort.textContent = '★ 評価が高い順';
    sort.onclick = () => { byRate = !byRate; sort.classList.toggle('on', byRate); document.querySelectorAll('[data-av]').forEach(paint); };
    bar.appendChild(sort);
    main.prepend(bar);
    new MutationObserver(decorate).observe(document.body, { childList: true, subtree: true });
    decorate();
  }

  // ── 重複の警告 ──
  const norm = v => String(v || '').replace(/[\s　-]/g, '').toLowerCase();
  const KEY = { index: 'av_db_v1', multi: 'av_multi_db_v1', anime: 'av_anime_db_v1', manga: 'av_manga_db_v1' }[page];
  document.addEventListener('input', e => {
    const t = e.target;
    if (!KEY || !t.matches || !t.matches('#f-name, #f-title, #f-code, input[data-field="code"]')) return;
    if (t.matches('input[data-field="title"]')) return;
    const value = norm(t.value);
    let current = null;
    try { current = editingId; } catch { /* 無いページ */ }
    const others = read(KEY, []).filter(x => x.id !== current);
    let hit = null;
    if (t.id === 'f-name') hit = others.find(x => norm(x.name) === value);
    else if (t.id === 'f-title') hit = others.find(x => norm(x.title) === value);
    else {
      const actresses = read('av_db_v1', []).filter(x => !(page === 'index' && x.id === current));
      const multi = read('av_multi_db_v1', []).filter(x => !(page === 'multi' && x.id === current));
      hit = multi.find(x => norm(x.code) === value) || actresses.find(a => (a.works || []).some(w => norm(w.code) === value));
    }
    let warn = t.parentElement.querySelector(':scope > .av-warn');
    if (!value || !hit) { if (warn) warn.remove(); return; }
    if (!warn) { warn = document.createElement('div'); warn.className = 'av-warn'; t.parentElement.appendChild(warn); }
    warn.textContent = '⚠ すでに登録があります：' + (hit.name || hit.title);
  });

  // ── 画像のドロップと貼り付け ──
  if (!window.avApp || !window.avApp.saveImage) return;
  const FIELD = '#f-photo, #f-thumb, input[data-field="thumb"], #img-urls';
  // 閉じた窓や、編集画面の裏に残った欄には入れない
  const visible = el => {
    if (!el || el.offsetParent === null) return false;
    const o = el.closest('#detail-overlay, #form-overlay');
    if (!o) return true;
    return o.classList.contains('open') && !(o.id === 'detail-overlay' && document.querySelector('#form-overlay.open'));
  };
  const targetFor = node => (node && node.closest && node.closest(FIELD))
    || (page === 'image' ? document.getElementById('img-urls') : [...document.querySelectorAll('#f-photo, #f-thumb, #addwork-form input[data-field="thumb"]')].find(visible));

  async function put(files, urls, target) {
    const found = [...urls];
    for (const f of files) {
      const url = await window.avApp.saveImage(await f.arrayBuffer());
      if (url) found.push(url);
    }
    if (!found.length) { alert('画像として読み込めませんでした。'); return; }
    if (page === 'image') { addImages(found); return; }
    target.value = found[0];
    target.dispatchEvent(new Event('input', { bubbles: true }));
  }
  const external = dt => dt && (dt.types.includes('Files') || dt.types.includes('text/uri-list'));
  document.addEventListener('dragover', e => { if (external(e.dataTransfer)) e.preventDefault(); });
  document.addEventListener('drop', e => {
    if (!external(e.dataTransfer)) return;
    e.preventDefault();
    const target = targetFor(e.target);
    if (!target) return;
    const files = [...e.dataTransfer.files];
    const urls = files.length ? [] : e.dataTransfer.getData('text/uri-list').split(/\r?\n/).filter(u => /^https?:\/\//i.test(u));
    put(files, urls, target);
  });
  document.addEventListener('paste', e => {
    const files = [...(e.clipboardData ? e.clipboardData.files : [])].filter(f => f.type.startsWith('image/'));
    const target = files.length && targetFor(e.target);
    if (!target) return;
    e.preventDefault();
    put(files, [], target);
  });
})();

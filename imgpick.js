// 画像をプレビューで見ながら選ぶ部品（新規作成）
// 使い方: attachImagePicker(入力欄の要素) で、その下に「プレビューから選ぶ」ボタンを付ける。
(function () {
  let overlay = null;
  let targetInput = null;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  function close() { overlay.classList.remove('open'); targetInput = null; }

  function ensureOverlay() {
    if (overlay) return;
    overlay = el('div', 'imgpick-overlay');
    overlay.innerHTML = `
      <div class="imgpick-modal" role="dialog" aria-modal="true" aria-label="画像を選ぶ">
        <div class="imgpick-head"><h3>画像を選ぶ</h3><button type="button" class="imgpick-x" data-act="close" title="閉じる">✕</button></div>
        <p class="imgpick-hint">画像のURLを1行に1つずつ貼り付けると、プレビューが並びます。使いたい画像をクリックすると入力欄に入ります。</p>
        <textarea class="imgpick-src" rows="3" placeholder="https://.../photo1.jpg&#10;https://.../photo2.jpg"></textarea>
        <div class="imgpick-grid"></div>
        <div class="imgpick-foot"><span class="imgpick-count"></span><button type="button" class="btn-ghost btn-sm" data-act="close">閉じる</button></div>
      </div>`;
    document.body.appendChild(overlay);

    overlay.addEventListener('click', e => {
      if (e.target === overlay || e.target.closest('[data-act="close"]')) close();
    });
    let timer;
    overlay.querySelector('.imgpick-src').addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(renderGrid, 250);
    });
    overlay.querySelector('.imgpick-grid').addEventListener('click', e => {
      const tile = e.target.closest('.imgpick-tile');
      if (!tile || tile.classList.contains('bad') || !targetInput) return;
      targetInput.value = tile.dataset.url;
      targetInput.dispatchEvent(new Event('input', { bubbles: true }));
      close();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && overlay.classList.contains('open')) close();
    });
  }

  function renderGrid() {
    const lines = overlay.querySelector('.imgpick-src').value.split(/\s+/);
    const urls = [...new Set(lines.filter(u => /^(https?|file|data):/i.test(u)))];
    const grid = overlay.querySelector('.imgpick-grid');
    grid.textContent = '';
    urls.forEach((url, i) => {
      const tile = el('button', 'imgpick-tile' + (targetInput && targetInput.value === url ? ' selected' : ''));
      tile.type = 'button';
      tile.dataset.url = url;
      const img = el('img');
      img.alt = '画像' + (i + 1);
      img.loading = 'lazy';
      img.onerror = () => { tile.classList.add('bad'); img.remove(); tile.querySelector('span').textContent = '読み込めません'; };
      img.src = url;
      tile.append(img, el('span', '', '画像' + (i + 1)));
      grid.appendChild(tile);
    });
    overlay.querySelector('.imgpick-count').textContent = urls.length ? urls.length + '件の候補' : '';
  }

  window.attachImagePicker = function (input) {
    if (!input || input.dataset.imgpick) return;
    input.dataset.imgpick = '1';
    const btn = el('button', 'imgpick-btn', '🖼 プレビューから選ぶ');
    btn.type = 'button';
    btn.addEventListener('click', () => {
      ensureOverlay();
      targetInput = input;
      overlay.querySelector('.imgpick-src').value = input.value.trim();
      overlay.classList.add('open');
      renderGrid();
      overlay.querySelector('.imgpick-src').focus();
    });
    input.insertAdjacentElement('afterend', btn);
  };
})();

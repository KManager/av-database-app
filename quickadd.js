// 詳細画面から、エピソード（アニメ）・巻（漫画）を追加する
(function () {
  const page = location.pathname.split('/').pop().replace('.html', '');
  const KIND = {
    anime: { list: 'episodes', name: 'エピソード', flag: 'watched' },
    manga: { list: 'volumes', name: '巻', flag: 'read' },
  }[page];
  if (!KIND) return;

  const style = document.createElement('style');
  style.textContent = `
.works-head { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px; font-size:12px; color:var(--text2); }
.addwork { display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:6px; margin-bottom:12px; padding:10px; background:var(--surface); border-radius:14px; }
.addwork input { width:100%; min-width:0; }
.addwork-buttons { display:flex; gap:6px; justify-content:flex-end; align-items:center; grid-column:1/-1; }`;
  document.head.appendChild(style);

  const value = (form, name) => form.querySelector('[data-field="' + name + '"]').value.trim();

  window.openQuickAdd = function (id) {
    const holder = document.getElementById('av-addwork');
    if (!holder) return;
    const opened = holder.querySelector('#addwork-form');
    if (opened) { opened.querySelector('[data-field="title"]').focus(); return; } // 入力中の内容は消さない
    holder.innerHTML = `
      <form class="addwork" id="addwork-form">
        <div><input data-field="title" placeholder="タイトル（空なら番号で表示）"></div>
        <div><input data-field="url" placeholder="リンクURL"></div>
        <div><input data-field="thumb" placeholder="サムネURL（画像のドロップ・貼り付けもできます）"></div>
        <div class="addwork-buttons">
          <button type="button" class="btn-ghost btn-sm" id="addwork-close">閉じる</button>
          <button type="submit" class="btn-primary btn-sm">保存</button>
        </div>
      </form>`;
    const form = holder.firstElementChild;
    attachImagePicker(form.querySelector('[data-field="thumb"]'));
    document.getElementById('addwork-close').onclick = () => { holder.textContent = ''; };
    form.addEventListener('submit', e => { e.preventDefault(); save(id, form); });
    form.querySelector('[data-field="title"]').focus();
  };

  function save(id, form) {
    const item = db.find(x => x.id === id);
    if (!item) return;
    const title = value(form, 'title'), url = value(form, 'url'), thumb = value(form, 'thumb');
    if (!(title || url || thumb)) { toast('⚠ タイトルかURLを入力してください'); return; }
    const before = item[KIND.list];
    item[KIND.list] = (before || []).concat({ id: uid(), title, url, thumb, [KIND.flag]: false });
    try { localStorage.setItem(DB_KEY, JSON.stringify(db)); }
    catch { item[KIND.list] = before; return; } // 保存できないときは入力を残す
    render();
    window.openDetail(id);
    window.openQuickAdd(id); // 続けて登録できるように開き直す
    toast(KIND.name + 'を追加しました');
  }
})();

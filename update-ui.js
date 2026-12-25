// 画面の右上に「更新」ボタンを置く（アプリ版のときだけ）
(function () {
  if (!window.avUpdate) return;
  const header = document.querySelector('header');
  if (!header) return;
  let box = header.querySelector('.header-actions');
  if (!box) { box = document.createElement('div'); box.className = 'header-actions'; header.appendChild(box); }
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'btn-update';
  btn.className = 'btn-ghost';
  btn.textContent = '⟳ 更新';
  btn.addEventListener('click', () => window.avUpdate.run());
  box.appendChild(btn);
  if (window.avUpdate.check) window.avUpdate.check().then(newer => { if (newer) btn.textContent = '⟳ 更新 ●'; }).catch(() => {});
})();

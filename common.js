// 全ページ共通: 保存失敗の通知・自動バックアップ・画像の保存・検索結果から開く
(function () {
  const KEYS = ['av_db_v1', 'av_multi_db_v1', 'av_anime_db_v1', 'av_manga_db_v1', 'av_image_db_v1'];

  const setItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    try {
      if (KEYS.includes(key)) keepDeleted(this, key, value);
      setItem.call(this, key, value);
    }
    catch (e) {
      setTimeout(() => alert('保存できませんでした。今の変更は残っていません。\n容量がいっぱいの可能性があります。先に HOME の「バックアップ」を押してください。'), 0);
      throw e;
    }
  };

  function keepDeleted(storage, key, value) {
    let before, after;
    try { before = JSON.parse(storage.getItem(key)) || []; after = JSON.parse(value) || []; } catch { return; }
    const ids = new Set(after.map(x => x && x.id));
    const gone = before.filter(x => x && x.id && !ids.has(x.id));
    if (!gone.length) return;
    let trash = [];
    try { trash = JSON.parse(storage.getItem('av_trash_v1')) || []; } catch { /* 作り直す */ }
    const at = new Date().toISOString();
    setItem.call(storage, 'av_trash_v1', JSON.stringify(gone.map(item => ({ key, item, at })).concat(trash).slice(0, 200)));
  }

  function snapshot() {
    const data = {};
    for (const key of KEYS) {
      try { data[key] = JSON.parse(localStorage.getItem(key)) || []; } catch { return null; }
    }
    data.image_page_memo = localStorage.getItem('image_page_memo') || '';
    try { data.av_marks_v1 = JSON.parse(localStorage.getItem('av_marks_v1')) || {}; } catch { data.av_marks_v1 = {}; }
    return data;
  }

  function imageUrls(data) {
    const urls = [];
    const walk = v => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => {
        if ((k === 'photo' || k === 'thumb' || k === 'cover' || k === 'src') && typeof x === 'string') urls.push(x);
        else walk(x);
      });
    };
    KEYS.forEach(k => walk(data[k]));
    return urls;
  }

  function protect() {
    if (!window.avApp) return;
    const data = snapshot();
    if (!data) return;
    window.avApp.autoBackup(JSON.stringify({ app: 'av-database-data', data }));
    window.avApp.cacheImages(imageUrls(data));
  }
  protect();
  window.addEventListener('pagehide', protect);
  setInterval(protect, 5 * 60 * 1000);

  const id = new URLSearchParams(location.search).get('open');
  if (id && typeof window.openDetail === 'function') window.openDetail(id);
})();

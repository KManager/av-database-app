# av-database-app

手元のパソコンだけにデータを保存する、作品管理アプリ（Electron）です。

アプリの「更新」ボタンは `release/latest.json` を取得します。
変更を公開するときは `version.json` の数字を増やし、`node tools/make-update.js` を実行します。

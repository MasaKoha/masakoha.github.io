# www.masakoha.com

静的な個人 Web ページです。`index.html` を開くだけで表示できます。

## Files

- `index.html`: ページ本体
- `styles.css`: スタイル定義
- `script.js`: スクロール時の表示アニメーション

## Publish

GitHub Pages でカスタムドメイン公開します。

- `https://www.masakoha.com/`
- `https://www.masakoha.com/index.html`

イベントページも同じリポジトリ配下で公開します。

- `https://www.masakoha.com/full-combo-legacy.html`
- `https://www.masakoha.com/sync-dive-club.html`

## microCMS

API ID `site` のオブジェクト形式 API に、次のテキストフィールドを用意します。
未入力の項目は既存の HTML を表示します。

| フィールド ID | 表示先 |
| --- | --- |
| `homeIntro` | トップの紹介文 |
| `profileIntro` | プロフィールの紹介文 |
| `engineerIntro` | エンジニアページの紹介文 |
| `appearancesIntro` | 出演ページの紹介文 |

初回は現在の公開文を登録し、公開済みコンテンツを使ってビルドを確認します。
フライヤーや出演履歴、リンク一覧、別リポジトリのサイトは対象外です。

- `github-pages` Environment の変数 `MICROCMS_SERVICE_DOMAIN` にサービス ID、同 Environment の Secret `MICROCMS_API_KEY` に `site` 専用の読み取りキーを登録します。下書き取得・書き込み権限は付与しません。
- PR とローカルはキーなしで検証できます。`node --test tools/build-site.test.mjs` と `node tools/build-site.mjs dist` を実行します。dist は新規のディレクトリを指定してください。
- 本番切り替え前に、GitHub Pages が main のルートから公開されていることを記録します。接続確認後に、Pages の Source を GitHub Actions に変更し、リポジトリ変数 `MICROCMS_PAGES_ENABLED` を `true` にしてからワークフローを手動実行します。公開中のドメインや DNS は変更しません。
- 有効化後は microCMS の「公開」で更新され、15 分ごとの定期ビルドで取り込みます。GitHub 側の待ち時間やサイトキャッシュで遅れる場合があります。急ぐ場合は Actions から手動実行できます。取得に失敗した場合はデプロイせず、前の公開内容を残します。
- 更新を取り消す場合は、CMS 側で元の文または差し替え文を公開し、Actions から手動ビルドして、公開ページで反映を確認します。空欄にして公開すると Git にある既存文に戻ります。CMS の「公開終了」だけでは前回の公開サイトから文面は消えません。
- 公開リポジトリで 60 日間 GitHub 上の活動がない場合、GitHub は定期実行を停止します。停止時は Actions でワークフローを再有効化し、手動実行してください。[GitHub の仕様](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)
- 切り戻す場合は、変数 `MICROCMS_PAGES_ENABLED` を無効にして、Pages の Source を main のルート公開に戻します。

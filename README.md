# SW2.5 セッションボード

ソード・ワールド2.5 のセッション用ローカルWebアプリ。ビルド不要の静的サイト（HTML/CSS/JS）なので、GitHub Pages にそのまま置けます。

詳しい仕様は [docs/仕様書.md](docs/仕様書.md)。

## 機能

- **盤面**: 「敵後衛 / 乱戦エリア / 味方後衛」の3ゾーン。コマはドラッグ&ドロップで移動（マウス・タッチ両対応）
- **コマ読込**: ゆとシートの「ココフォリア駒出力」JSON（推奨）、ゆとシートのJSON（PC・魔物）を読み込み
- **コマンドパレット**: コマをタップ → パレットの行をタップでそのコマとして実行。✎ で入力欄に送って編集してから送信
- **チャット**: 自由入力＋ダイスコマンド。`{変数}` 置換、`:HP-5` でステータス変更
- **ダイス**: BCDice「SwordWorld2.5」互換（2D6判定、威力表 `K20[9]+10`、`$+1`、`#1`、`H`/`OH`/`DB`、`r`、`ad`、`gf`、`sf`/`tf`/`sz`、超越判定、Dru、Bib、Gr、FT、TT など）。一覧はメニュー →「ダイスコマンド一覧」
- 状態はブラウザの localStorage に自動保存。メニューから JSON で保存・復元、チャットログのテキスト保存

## ローカルで動かす

```powershell
powershell -ExecutionPolicy Bypass -File tools\serve.ps1
```

http://localhost:8025/ を開く。

## GitHub Pages で公開

リポジトリの Settings → Pages → Build and deployment で「Deploy from a branch」、ブランチ `main` / フォルダ `/ (root)` を選ぶ。

## 構成

| ファイル | 内容 |
|---|---|
| `index.html` | 画面 |
| `css/style.css` | スタイル（スマホは縦並び、900px以上は盤面とチャットを横並び） |
| `js/dice.js` | ダイスエンジン（BCDice SwordWorld2.5 の移植） |
| `js/character.js` | JSON読込・チャットパレット・変数展開 |
| `js/app.js` | UI（盤面・ドラッグ・チャット・パレット） |

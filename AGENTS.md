<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## おしたくアプリ — このリポジトリを触るAIへの共通ルール

- 目的：子どもが iPad で使う「あさ／よる」のお支度チェックアプリ。
- 構成は固定：Next.js（静的書き出し `output: "export"` → `out/`）＋ GitHub Pages（`.github/workflows/deploy.yml` が main への push で自動公開）。公開URL：https://hibiki626.github.io/oshitaku-app/ 。別の構成・別のホスティングに変えない。
- 🚨 GitHub Pages・Public リポジトリ・認証なしでの公開は、オーナーの判断による社内ルールの**例外**（2026-12-15・対象はこのアプリだけ）。勝手に Private に戻したり Cloudflare に移したりしない。逆に、この例外を他のアプリに広げない。
- 例外の前提：個人情報・秘密の値を一切入れない（リポジトリも公開URLも誰でも見られる）。前提が崩れる変更（ログイン・サーバー・個人情報の保存など）が必要になったら、作業を止めてオーナーに相談する。
- サイトは `/oshitaku-app/` の下に置かれる（`next.config.ts` の `basePath`）。画像などのパスを書くときは、これを付けるか相対パスにする。
- データは iPad の localStorage のみ（キー：`oshitaku:items:v2` / `oshitaku:done:v1` / `oshitaku:morningVer`・`oshitaku:nightVer`＝初期項目を作り直した版の印。保存済みの内容を直すときはこの値を上げて1回だけ移しかえる）。サーバーやデータベースを追加しない。
- APIキー・パスワード・トークンをコードやこのリポジトリに書かない（このアプリは秘密の値を使わない作り）。
- 子どもの本名・写真・個人情報をコードやリポジトリに入れない。カードの絵は絵文字（またはイラスト）を使う。
- 独自のパスワード／PIN 認証を作らない。設定画面の「⚙️長押し」は子どもの誤操作よけで、認証ではない。
- 変更したら `npm run lint` と `npm run build` が通ることを確認する。
- 夜は列に分ける（縦割り）：19〜20時・20〜21時・「あったら」（時間を決めない、ある日だけの項目）。時間帯は `app/OshitakuApp.tsx` の `GROUPS`、各項目の `group` で振り分け。
- 🚨 文字が切れない作りを壊さない：カードの大きさは `computeLayout()`（項目数×画面サイズで自動決定）、文字は `useLayoutEffect` の実測で入るまで縮小→それでも入らなければ2行。項目の追加・名前変更・見た目の変更をしたら、iPad横画面（1180×820 と 1024×700）で、はみ出し0・文字切れ0・下の「リセット」ボタンが画面内、を確認してから公開する。「…」で省略する作りに戻さない。
- 季節の背景：1年を12の季節に分けて日付で自動で変わる。期間と飾りの絵文字＝`app/OshitakuApp.tsx` の `SEASONS`、絵と色＝`make-seasons.mjs`（直したら `node make-seasons.mjs` で `app/seasons.css` を作り直す。`seasons.css` は直接直さない）。URL に `?season=名前`（例 `?season=sakura`）を付けると試しに見られる。
- お誕生日：設定画面で入れた日だけ誕生日の背景になる。🚨 **日付は個人情報なので、コード・この文書・コミットメッセージに書かない**（iPad の中だけに保存）。
- 長い名前は `withBreaks()` が「を・に・の」のあとと「（」の前で折り返す（ことばの途中で切らない）。
- 毎朝4時にアプリが自分で読みこみ直す（`reloadApp()`）。mainに入れた変更は翌朝 iPad に自動で入る＝公開前の確認を省かない。
- 主なファイル：`app/OshitakuApp.tsx`（画面と動き）、`app/globals.css`（見た目）、`app/page.tsx`（ブラウザ内だけで読み込む入口）。

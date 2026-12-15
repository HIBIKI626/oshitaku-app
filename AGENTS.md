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
- 構成は固定：Next.js（静的書き出し `output: "export"` → `out/`）＋ Cloudflare Workers の静的アセット配信 ＋ Cloudflare Access（許可したメールのみ）。別の構成・別のホスティングに変えない。
- データは iPad の localStorage のみ（キー：`oshitaku:items:v1` / `oshitaku:done:v1`）。サーバーやデータベースを追加しない。
- APIキー・パスワード・トークンをコードやこのリポジトリに書かない（必要なら Cloudflare の Secrets）。
- 子どもの本名・写真・個人情報をコードやリポジトリに入れない。カードの絵は絵文字（またはイラスト）を使う。
- 独自のパスワード／PIN 認証を作らない。設定画面の「⚙️長押し」は子どもの誤操作よけで、認証ではない。
- リポジトリは必ず Private。
- 変更したら `npm run lint` と `npm run build` が通ることを確認する。
- 主なファイル：`app/OshitakuApp.tsx`（画面と動き）、`app/globals.css`（見た目）、`app/page.tsx`（ブラウザ内だけで読み込む入口）。

# frontend

Next.js (App Router) のフロントエンド。起動・検証コマンドはリポジトリ直下の `AGENTS.md` の Commands を見る。

| 項目 | 責務 |
|---|---|
| `app/` | ページとレイアウト(索引は `app/README.md`) |
| `components/` | ページから使う UI コンポーネント(索引は `components/README.md`) |
| `lib/` | UI を持たない処理と型(索引は `lib/README.md`) |
| `public/` | 静的ファイル(OGP 画像など) |
| `.gitignore` | frontend 固有の git 除外設定 |
| `eslint.config.mjs` | ESLint の設定 |
| `next.config.ts` | Next.js の設定 |
| `package.json` | 依存パッケージと npm scripts |
| `package-lock.json` | 依存バージョンの固定(npm が生成) |
| `postcss.config.mjs` | Tailwind CSS 用の PostCSS 設定 |
| `tsconfig.json` | TypeScript の設定 |

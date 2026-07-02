# AGENTS.md — mindful-ride-navigator

<!-- 共通ルールは ~/dev/central-docs/AGENTS.md(グローバル設定として読み込まれる)。 -->

## 概要

- 目的: メンタルコンディションと場所から最適なサイクリングルートを生成する AI アプリ
- GitHub: `MegGitHub/mindful-ride-navigator`
- デプロイ: frontend = Vercel、backend = Render(どちらも手動。エージェントはデプロイしない)

## スタックと構成

- `frontend/` — Next.js (App Router) + TypeScript + Tailwind CSS。地図は React Leaflet + OSRM
- `backend/` — FastAPI (Python >= 3.14、uv 管理) + Google Gemini API。GPX 生成に gpxpy

## Commands

| 用途 | コマンド | 備考 |
|---|---|---|
| frontend dev | `cd frontend && npm run dev` | |
| frontend build | `cd frontend && npm run build` | |
| frontend lint | `cd frontend && npm run lint` | |
| frontend typecheck | `cd frontend && npx tsc --noEmit` | package.json に script は無い |
| backend dev | `cd backend && uv run uvicorn main:app --reload` | 要 `.env`(Gemini API キー) |

- テストは未整備。検証ループでは build + lint + typecheck をグリーンの条件とする。
  テストを追加した場合はこの表を更新すること。

## タスク管理

このプロジェクトの Issue は `MegGitHub/mindful-ride-navigator` に作成し、Project #3 で管理する。
運用ルール: `~/dev/central-docs/rules/task-management.md`

## プロジェクト固有の規約

- ブランチは `feat/<issue番号>-<slug>` 形式(既存の `feat/implement-route-conditions` 等の慣習を継承)
- バックエンドの Gemini モデルはフォールバック順(gemini-2.5-flash → gemini-flash-latest →
  gemini-2.0-flash)を維持する

# AGENTS.md — mindful-ride-navigator

<!-- このファイルはリポジトリにコミットする実ファイル。CLAUDE.md はこのファイルへの相対 symlink。 -->
<!-- 共通ルールは ~/dev/central-docs/AGENTS.md(グローバル設定として読み込まれる)。 -->

## 概要

- 目的: メンタルコンディションと場所から最適なサイクリングルートを生成する AI アプリ
- GitHub: `MegGitHub/mindful-ride-navigator`
- デプロイ: frontend = Vercel、backend = Render(どちらも手動。エージェントはデプロイしない)

## スタックと構成

- 共通既定の技術は `~/dev/central-docs/rules/tech-stack.md` に従う。このリポジトリ固有の例外のみここに書く。
- `frontend/` — Next.js (App Router) + TypeScript + Tailwind CSS。地図は React Leaflet + OSRM
- `backend/` — FastAPI (Python >= 3.14、uv 管理) + Google Gemini API。GPX 生成に gpxpy
- 主要フォルダは `frontend/`・`frontend/app/`・`frontend/components/`・`frontend/lib/`・`backend/`。各フォルダの直下に、中の各ファイル・フォルダの責務を1行ずつ書いた `README.md`(索引)を置く。判定基準は `~/dev/central-docs/rules/design-principles.md`。

## Commands

<!-- 検証ループ(~/dev/central-docs/rules/development-loop.md)がここを参照する。実際に動くコマンドを書くこと。 -->

| 用途 | コマンド | 備考 |
|---|---|---|
| frontend dev | `cd frontend && npm run dev` | |
| build | `cd frontend && npm run build` | |
| test | なし | テストは未整備。検証ループでは build・lint・typecheck・unused をグリーンの条件とする |
| lint | `cd frontend && npm run lint` | |
| typecheck | `cd frontend && npm run typecheck` | |
| unused | `cd frontend && npm run unused && cd ../backend && uv run vulture . --exclude .venv --min-confidence 80` | frontend は knip、backend は vulture。vulture は信頼度 80 未満を報告しない(FastAPI のデコレータ付き関数や Pydantic のフィールドを誤検出するため) |
| backend setup | `cd backend && uv sync && cp .env.example .env` | `.env` の `GEMINI_API_KEY` に API キーを設定する |
| backend dev | `cd backend && uv run uvicorn main:app --reload` | |

- テストを追加したら、この表の test 行を更新する。

## 仕様書と決定記録

- 製品仕様: `docs/specs/<feature>.md`(機能単位。まだ無い)。更新の規則は `~/dev/central-docs/rules/spec-sync.md`。
- 横断的な決定: `docs/decisions/NNNN-<slug>.md`(ADR。まだ無い)。局所的な決定はコードコメント。規則は `~/dev/central-docs/rules/decision-records.md`。
- 公開しない情報はこのリポジトリに置かない(対象と置き場所は `~/dev/central-docs/rules/spec-sync.md`)。

## タスク管理

このプロジェクトの Issue は `MegGitHub/mindful-ride-navigator` に作成し、Project #3 で管理する。
運用ルール: `~/dev/central-docs/rules/task-management.md`

## プロジェクト固有の規約

- バックエンドの Gemini モデルはフォールバック順(gemini-2.5-flash → gemini-flash-latest →
  gemini-2.0-flash)を維持する

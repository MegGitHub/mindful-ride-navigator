# backend

FastAPI のバックエンド。セットアップ・起動コマンドはリポジトリ直下の `AGENTS.md` の Commands を見る。

| 項目 | 責務 |
|---|---|
| `main.py` | FastAPI アプリ本体(CORS 設定とエンドポイント) |
| `config.py` | 環境変数からの設定読み込み |
| `schemas.py` | API のリクエストとレスポンスの型 |
| `prompt.py` | ユーザーの条件から Gemini へのプロンプトを組み立てる |
| `gemini.py` | Gemini API の呼び出し(モデル選択・フォールバック・クォータ制限の扱い) |
| `gpx_export.py` | 経由地から GPX を生成する |
| `pyproject.toml` | Python のバージョン要件と依存パッケージ(vulture は dev 依存) |
| `uv.lock` | 依存バージョンの固定(uv が生成) |
| `requirements.txt` | Render 用の依存一覧(`uv export --format requirements-txt` の生成物) |
| `.env.example` | 環境変数の見本(`.env` にコピーして API キーを設定する) |
| `.gitignore` | backend 固有の git 除外設定 |
| `.python-version` | uv が使う Python のバージョン |

# backend

FastAPI のバックエンド。セットアップ・起動コマンドはリポジトリ直下の `AGENTS.md` の Commands を見る。

| 項目 | 責務 |
|---|---|
| `main.py` | API 本体(Gemini によるルート生成、GPX 生成、CORS 設定、エンドポイント) |
| `pyproject.toml` | Python のバージョン要件と依存パッケージ |
| `uv.lock` | 依存バージョンの固定(uv が生成) |
| `requirements.txt` | Render 用の依存一覧(`uv export --format requirements-txt` の生成物) |
| `.env.example` | 環境変数の見本(`.env` にコピーして API キーを設定する) |
| `.gitignore` | backend 固有の git 除外設定 |
| `.python-version` | uv が使う Python のバージョン |

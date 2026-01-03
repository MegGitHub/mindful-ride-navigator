# Backend

## セットアップ

### 1. 依存関係のインストール

```bash
uv sync
```

### 2. 環境変数の設定

`.env` ファイルを `backend` ディレクトリに作成し、以下の内容を追加してください：

```env
GEMINI_API_KEY=your_api_key_here
```

APIキーは以下のURLから取得できます：
https://aistudio.google.com/app/apikey

### 3. サーバーの起動

```bash
uv run python main.py
```

サーバーは `http://0.0.0.0:8000` で起動します。

## API エンドポイント

### POST /generate_route

ユーザーの気分に基づいてドライブルートを生成します。

**リクエスト:**
```json
{
  "mood": "リラックスしたい"
}
```

**レスポンス:**
```json
{
  "title": "ルート名",
  "description": "提案理由と詳細な説明",
  "estimated_duration": 120,
  "route_type": "Nature",
  "waypoints": ["経由地1", "経由地2", "経由地3"]
}
```










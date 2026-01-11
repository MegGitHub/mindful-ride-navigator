# Mindful Ride Navigator

ユーザーの「メンタルコンディション」と「場所」を入力することで、最適なサイクリングルートを生成するAIアプリケーション。
単なるナビゲーションではなく、マインドフルネスの観点を取り入れ、心身のリフレッシュを目的としたルート選定を行うプロダクトです。

![App Screenshot](./frontend/public/ogp.png)

## Demo
**[Launch App](https://mindful-ride-navigator.vercel.app/)**
*(Note: バックエンドにRenderの無料プランを使用しているため、初回リクエスト時はコールドスタートにより50秒程度の遅延が発生します)*

## Tech Stack

### Frontend
- **Framework:** Next.js (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Map Integration:** 
  - **React Leaflet** - Leaflet地図ライブラリのReactラッパー。インタラクティブな地図表示を実現。
  - **OpenStreetMap** - オープンソースの地図タイルデータを表示。
  - **OSRM (Open Source Routing Machine)** - 自転車用のルーティングAPI。経由地間の実際の道路ルートを計算し、直線ではなく走行可能な経路を表示。
- **Infrastructure:** Vercel

### Backend
- **Framework:** FastAPI (Python >=3.14)
- **AI Model:** Google Gemini API - 複数のFlashモデルを優先順位で試行（gemini-2.5-flash > gemini-flash-latest > gemini-2.0-flash）。
- **Libraries:** 
  - **gpxpy** - GPX（GPS Exchange Format）ファイルの生成ライブラリ。生成されたルートを標準的なGPX形式でエクスポート可能にし、GarminやWahooなどのデバイスで利用可能。
  - **Pydantic** - データバリデーションとシリアライゼーション。
- **Infrastructure:** Render

## Technical Highlights

### 1. 曖昧な自然言語入力を構造化データへ変換
ユーザーの入力する「モヤモヤする」「仕事終わりにサクッと走りたい」といった非定型な感情データを、LLM (Gemini) を介して解析。
`MoodRequest` モデルを通じて、ルート検索に必要なパラメータ（距離・エリア・経由地の特性）へマッピングし、マインドフルネスな体験に適した場所を選定させています。

### 2. Issue駆動開発 (Issue-driven Development)
開発途中からですが、GitHub Issuesを活用し、要件定義から実装までをタスク単位で管理。
`feat/implement-route-conditions` のように機能ごとにブランチを切り、Pull Requestベースでの開発フローを徹底しました。
- [Closed Issues Log](https://github.com/MegGitHub/mindful-ride-navigator/issues?q=is%3Aissue%20state%3Aclosed)

### 3. 実用性を重視したGPXエクスポート機能
MVPとしての体験を完結させるため、Web上のルート提案だけで終わらせず、実機（Garmin, Wahoo等）への連携を実装。
生成された経由地データ（Waypoints）をOSRMで経路補正し、標準的なGPXフォーマットとして出力・ダウンロード可能にしました。

## Future Roadmap
- **User Personalization:** 過去の走行ログや好みに基づくレコメンデーション
- **Social Implementation:** 実際に走行したログのシェア機能（Strava API連携）
- **Brain-Tech Integration:** ウェアラブルデバイスから取得した脳波・心拍データに基づく、リアルタイムなルート最適化

## Author
**KOBAYASHI Meguru**
- Background: AI Engineering / Computational Psychiatry
- [GitHub](https://github.com/MegGitHub)
- [Zenn](https://zenn.dev/meg_zenn)
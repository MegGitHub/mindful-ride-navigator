import json
import logging
import os

import google.genai as genai
import gpxpy
import gpxpy.gpx
import uvicorn
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# ロギングの設定
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# 環境変数の読み込み
load_dotenv()

# Gemini APIの設定
api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    raise ValueError(
        "GEMINI_API_KEY is not set in environment variables.\n"
        "Please create a .env file in the backend directory with the following content:\n"
        "  GEMINI_API_KEY=your_api_key_here\n"
        "Get your API key from: https://aistudio.google.com/app/apikey"
    )

client = genai.Client(api_key=api_key)

# 利用可能なモデルを取得してキャッシュ
available_models = None


def get_available_models():
    """利用可能なモデルを取得（最も安くて反応性が良いFlashモデルを優先）"""
    global available_models
    if available_models is None:
        try:
            models = list(client.models.list())
            logger.info("Fetching available models...")

            # すべてのモデル名を取得
            all_model_names = []
            for model in models:
                model_name = (
                    model.name.split("/")[-1] if hasattr(model, "name") else str(model)
                )
                all_model_names.append(model_name)

            logger.info(f"All available model names: {all_model_names}")

            # 最も安くて反応性が良いFlashモデルを優先順位で選択
            # 1. gemini-2.5-flash（最新のFlashモデル、高速・低コスト）
            # 2. gemini-flash-latest（最新の安定版Flash）
            # 3. gemini-2.0-flash（2.0系Flash）
            # 4. その他のFlashモデル

            priority_models = []

            # 1. gemini-2.5-flash を最優先
            if "gemini-2.5-flash" in all_model_names:
                priority_models.append("gemini-2.5-flash")
                logger.info(
                    "Found gemini-2.5-flash (recommended: fastest and cheapest)"
                )

            # 2. gemini-flash-latest を次に優先
            if "gemini-flash-latest" in all_model_names:
                priority_models.append("gemini-flash-latest")
                logger.info("Found gemini-flash-latest (fallback)")

            # 3. gemini-2.0-flash をフォールバック
            if "gemini-2.0-flash" in all_model_names:
                priority_models.append("gemini-2.0-flash")
                logger.info("Found gemini-2.0-flash (fallback)")

            if priority_models:
                available_models = priority_models
                logger.info(f"Selected models (priority order): {available_models}")
            else:
                logger.warning("No preferred Flash models found, using fallback")
                available_models = [
                    "gemini-2.5-flash",
                    "gemini-flash-latest",
                    "gemini-2.0-flash",
                ]

        except Exception as e:
            logger.warning(f"Failed to list models: {e}, using fallback models")
            logger.exception(e)
            # フォールバック: 最も安くて反応性が良いモデル
            available_models = [
                "gemini-2.5-flash",
                "gemini-flash-latest",
                "gemini-2.0-flash",
            ]
    return available_models


# FastAPIアプリのインスタンス化
app = FastAPI()

# CORSミドルウェアの設定
# 環境変数からフロントエンドURLを取得
frontend_url = os.getenv("FRONTEND_URL")
cors_origins = []

# 開発用として localhost:3000 を許可
cors_origins.append("http://localhost:3000")

# 環境変数が設定されていれば追加
if frontend_url:
    cors_origins.append(frontend_url)
    logger.info(f"Added FRONTEND_URL to CORS origins: {frontend_url}")

# 環境変数が設定されていない場合は全許可（デプロイ初期のトラブル防止）
if not frontend_url:
    logger.warning("FRONTEND_URL is not set, allowing all origins (CORS: *)")
    cors_origins = ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# データモデル (Pydantic)
class MoodRequest(BaseModel):
    mood: str
    location: str
    distance: str | None = None
    duration: str | None = None
    purpose: str | None = None


class Waypoint(BaseModel):
    name: str
    latitude: float
    longitude: float


class RouteResponse(BaseModel):
    title: str
    description: str
    estimated_duration: int
    route_type: str
    waypoints: list[Waypoint]
    gpx_data: str


def generate_gpx(waypoints: list[Waypoint], route_title: str) -> str:
    """経由地リストからGPXデータ(XML文字列)を生成"""
    gpx = gpxpy.gpx.GPX()

    # GPXトラックを作成
    gpx_track = gpxpy.gpx.GPXTrack()
    gpx_track.name = route_title
    gpx.tracks.append(gpx_track)

    # トラックセグメントを作成
    gpx_segment = gpxpy.gpx.GPXTrackSegment()
    gpx_track.segments.append(gpx_segment)

    # 各経由地をトラックポイントとして追加
    for waypoint in waypoints:
        gpx_segment.points.append(
            gpxpy.gpx.GPXTrackPoint(
                latitude=waypoint.latitude,
                longitude=waypoint.longitude,
                name=waypoint.name,
            )
        )

    # GPXをXML文字列として返す
    return gpx.to_xml()


# エンドポイント
@app.get("/")
async def health_check():
    """ヘルスチェック用のルートエンドポイント"""
    return {"status": "ok", "message": "Backend is running"}


@app.post("/generate_route", response_model=RouteResponse)
async def generate_route(request: MoodRequest):
    try:
        logger.info(
            f"Received request with mood: {request.mood}, location: {request.location}, distance: {request.distance}, duration: {request.duration}, purpose: {request.purpose}"
        )

        # Geminiへのプロンプト作成
        prompt = f"""
あなたはサイクリングルート提案AIです。ユーザーの気分と条件に基づいて最適なサイクリングルートを提案してください。

【重要】以下の条件を必ず守ってください：
1. **location（{request.location}）を必ずルートの出発点または中心地として扱ってください**
2. この場所から実際にアクセス可能な、現実的なサイクリングルートを提案してください
3. 指定された場所が曖昧な場合でも、その周辺の最適なスポットを推測して提案してください
4. **各経由地について、必ず具体的な緯度(latitude)と経度(longitude)を推測して含めてください**
5. **座標は{request.location}周辺の実在する場所の正確な座標を推測してください**

ユーザーの条件:
- 気分: {request.mood}
- 場所: {request.location} （この場所を中心にルートを作成してください）
"""

        # 距離感の指定がある場合
        if request.distance:
            distance_guidance = {
                "short": "短距離（5-10km程度）で、気軽に楽しめるルート",
                "medium": "中距離（10-20km程度）で、適度な運動になるルート",
                "long": "長距離（20km以上）で、しっかりとしたサイクリングを楽しめるルート",
            }
            guidance = distance_guidance.get(
                request.distance, f"距離感: {request.distance}"
            )
            prompt += f"- 距離: {guidance}\n"

        # 所要時間の指定がある場合
        if request.duration:
            duration_guidance = {
                "30min": "30分程度で完走できる短めのルート",
                "1h": "1時間程度で楽しめるルート",
                "half_day": "半日（2-3時間）かけてゆっくり楽しめるルート",
            }
            guidance = duration_guidance.get(
                request.duration, f"所要時間: {request.duration}"
            )
            prompt += f"- 時間: {guidance}\n"

        # 目的の指定がある場合
        if request.purpose:
            purpose_guidance = {
                "refresh": "リフレッシュを目的とした、開放的で気持ちの良いルート。自然や景色を楽しめる場所を重視してください",
                "meditation": "瞑想的な体験を目的とした、静かで落ち着いた雰囲気のルート。心を落ち着けられる場所を選んでください",
                "sightseeing": "観光を目的とした、見どころの多いルート。文化的・歴史的スポットを含めてください",
                "nature": "自然を感じることを目的とした、緑豊かな公園や川沿い、森林など自然環境に囲まれたルート。四季の移ろいや野鳥のさえずり、木々の香りなど、五感で自然を体感できる場所を選んでください",
                "fitness": "フィットネスを目的とした、体力向上や健康維持に適したルート。適度な負荷がかかる道を選び、カロリー消費や心肺機能の向上を意識したコース設定にしてください",
            }
            guidance = purpose_guidance.get(request.purpose, f"目的: {request.purpose}")
            prompt += f"- 目的: {guidance}\n"

        prompt += """
以下のJSON形式で必ず出力してください:
{
    "title": "ルート名（場所名を含めてください）",
    "description": "提案理由と詳細な説明（指定された場所を中心としたルートであることを明記し、気分・距離・時間・目的に合わせた内容にしてください）",
    "estimated_duration": 所要時間(分単位の整数、指定された時間を考慮してください),
    "route_type": "ルートタイプ(例: Nature, City, Coastal, Mountain)",
    "waypoints": [
        {
            "name": "経由地1（具体的な場所名、日本語のみ）",
            "latitude": 緯度(float型、例: 35.6812),
            "longitude": 経度(float型、例: 139.7671)
        },
        {
            "name": "経由地2（具体的な場所名、日本語のみ）",
            "latitude": 緯度(float型),
            "longitude": 経度(float型)
        },
        {
            "name": "経由地3（具体的な場所名、日本語のみ）",
            "latitude": 緯度(float型),
            "longitude": 経度(float型)
        }
    ]
}

【重要な注意事項】:
- 必ずJSON形式のみで出力し、他の説明文は含めないでください
- waypointsには、指定された場所（{request.location}）周辺の実在する具体的なスポット名を含めてください
- 各waypointの"name"は日本語のみで記載し、英語表記や括弧書きの英語は一切含めないでください
  例: "明治神宮前駅"（正しい）、"明治神宮前駅 (Meiji Jingu Mae Station)"（間違い）
- **各waypointには必ず"latitude"と"longitude"を含めてください（必須）**
- **座標は{request.location}周辺の実在する場所の正確な座標を推測して記載してください**
- 緯度・経度は小数点以下4桁程度の精度で記載してください（例: 35.6812, 139.7671）
"""

        # Gemini APIを呼び出し、JSON形式で返すように指定
        logger.info("Calling Gemini API...")

        # 利用可能なモデルを取得（最も安くて反応性が良いFlashモデル）
        model_names = get_available_models()
        if not model_names:
            # フォールバック: 最も安くて反応性が良いモデル
            model_names = [
                "gemini-2.5-flash",
                "gemini-flash-latest",
                "gemini-2.0-flash",
            ]

        response = None
        last_error = None
        quota_exceeded = False
        retry_after_seconds = None

        for model_name in model_names:
            try:
                logger.info(f"Trying model: {model_name}")
                # google-genaiライブラリの正しいAPI形式を使用
                response = client.models.generate_content(
                    model=model_name,
                    contents=[prompt],
                    config={"response_mime_type": "application/json"},
                )
                logger.info(f"Successfully called model: {model_name}")
                break
            except Exception as model_err:
                error_str = str(model_err)
                logger.warning(f"Model {model_name} failed: {model_err}")

                # 429エラー（クォータ制限）を検出
                if (
                    "429" in error_str
                    or "RESOURCE_EXHAUSTED" in error_str
                    or "quota" in error_str.lower()
                ):
                    quota_exceeded = True
                    # リトライ時間を抽出（秒単位）
                    import re

                    retry_match = re.search(
                        r"retry in ([\d.]+)s", error_str, re.IGNORECASE
                    )
                    if retry_match:
                        retry_after_seconds = float(retry_match.group(1))

                last_error = model_err
                continue

        if response is None:
            logger.error(f"All models failed. Last error: {last_error}")

            # クォータ制限エラーの場合は特別なメッセージを返す
            if quota_exceeded:
                if retry_after_seconds:
                    retry_minutes = int(retry_after_seconds / 60) + 1
                    error_message = (
                        f"Gemini APIの利用制限に達しました。"
                        f"約{retry_minutes}分後に再度お試しください。"
                        f"（無料プランでは1日あたり20リクエストまで利用可能です）"
                    )
                else:
                    error_message = (
                        "Gemini APIの利用制限に達しました。"
                        "しばらく時間をおいてから再度お試しください。"
                        "（無料プランでは1日あたり20リクエストまで利用可能です）"
                    )
                raise HTTPException(
                    status_code=429,
                    detail=error_message,
                )

            # その他のエラーの場合
            raise HTTPException(
                status_code=500,
                detail="ルートの生成に失敗しました。しばらく時間をおいてから再度お試しください。",
            )

        logger.info("Received response from Gemini API")
        logger.debug(f"Response object type: {type(response)}")
        logger.debug(f"Response object attributes: {dir(response)}")

        # レスポンスのテキストを取得
        response_text = None
        if hasattr(response, "text") and response.text:
            response_text = response.text
        elif hasattr(response, "candidates") and response.candidates:
            # 代替のレスポンス形式を試す
            if hasattr(response.candidates[0], "content"):
                if hasattr(response.candidates[0].content, "parts"):
                    if response.candidates[0].content.parts:
                        response_text = response.candidates[0].content.parts[0].text
                elif hasattr(response.candidates[0].content, "text"):
                    response_text = response.candidates[0].content.text
        elif hasattr(response, "result"):
            # 別のレスポンス形式
            if hasattr(response.result, "text"):
                response_text = response.result.text

        if not response_text:
            logger.error(f"Invalid response from Gemini API. Response: {response}")
            logger.error(
                f"Response type: {type(response)}, dir: {[attr for attr in dir(response) if not attr.startswith('_')]}"
            )
            raise HTTPException(
                status_code=500,
                detail="Invalid response from Gemini API: Could not extract text from response",
            )

        logger.info(
            f"Response text: {response_text[:200]}..."
        )  # 最初の200文字をログに記録

        # JSONをパース
        try:
            route_data = json.loads(response_text)
        except json.JSONDecodeError as json_err:
            logger.error(f"JSON decode error. Response text: {response_text}")
            raise HTTPException(
                status_code=500,
                detail=f"Failed to parse JSON response: {str(json_err)}. Response: {response_text[:500]}",
            )

        # waypointsをWaypointオブジェクトに変換
        waypoints = [Waypoint(**wp) for wp in route_data["waypoints"]]

        # GPXデータを生成
        gpx_data = generate_gpx(waypoints, route_data["title"])

        # RouteResponseオブジェクトとして返す
        logger.info(f"Successfully parsed route data: {route_data}")
        return RouteResponse(
            title=route_data["title"],
            description=route_data["description"],
            estimated_duration=route_data["estimated_duration"],
            route_type=route_data["route_type"],
            waypoints=waypoints,
            gpx_data=gpx_data,
        )

    except HTTPException:
        # HTTPExceptionはそのまま再発生
        raise
    except Exception as e:
        logger.exception(f"Unexpected error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error generating route: {str(e)}")


# 実行ブロック
if __name__ == "__main__":
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)

"""FastAPI アプリ本体(CORS 設定とエンドポイント)。"""

import json
import logging

import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from config import FRONTEND_URL, PORT
from gemini import generate_json_text
from gpx_export import generate_gpx
from prompt import build_prompt
from schemas import MoodRequest, RouteResponse, Waypoint

# ロギングの設定
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# FastAPIアプリのインスタンス化
app = FastAPI()

# CORSミドルウェアの設定
if FRONTEND_URL:
    # 開発用の localhost:3000 と、環境変数のフロントエンドURLを許可
    cors_origins = ["http://localhost:3000", FRONTEND_URL]
    logger.info(f"Added FRONTEND_URL to CORS origins: {FRONTEND_URL}")
else:
    # 環境変数が設定されていない場合は全許可（デプロイ初期のトラブル防止）
    logger.warning("FRONTEND_URL is not set, allowing all origins (CORS: *)")
    cors_origins = ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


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

        response_text = generate_json_text(build_prompt(request))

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
    uvicorn.run("main:app", host="0.0.0.0", port=PORT, reload=True)

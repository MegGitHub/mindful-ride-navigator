import json
import logging
import os

import google.genai as genai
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
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# データモデル (Pydantic)
class MoodRequest(BaseModel):
    mood: str


class RouteResponse(BaseModel):
    title: str
    description: str
    estimated_duration: int
    route_type: str
    waypoints: list[str]


# エンドポイント
@app.post("/generate_route", response_model=RouteResponse)
async def generate_route(request: MoodRequest):
    try:
        logger.info(f"Received request with mood: {request.mood}")

        # Geminiへのプロンプト作成
        prompt = f"""
あなたはサイクリングルート提案AIです。ユーザーの気分に基づいて最適なサイクリングルートを提案してください。

ユーザーの気分: {request.mood}

以下のJSON形式で必ず出力してください:
{{
    "title": "ルート名",
    "description": "提案理由と詳細な説明",
    "estimated_duration": 所要時間(分単位の整数),
    "route_type": "ルートタイプ(例: Nature, City, Coastal)",
    "waypoints": ["経由地1", "経由地2", "経由地3"]
}}

必ずJSON形式のみで出力し、他の説明文は含めないでください。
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
                logger.warning(f"Model {model_name} failed: {model_err}")
                last_error = model_err
                continue

        if response is None:
            logger.error(f"All models failed. Last error: {last_error}")
            # 利用可能なモデルリストも含めてエラーメッセージを返す
            raise HTTPException(
                status_code=500,
                detail=f"Failed to generate content with any available model. Tried: {model_names}. Last error: {str(last_error)}",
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

        # RouteResponseオブジェクトとして返す
        logger.info(f"Successfully parsed route data: {route_data}")
        return RouteResponse(**route_data)

    except HTTPException:
        # HTTPExceptionはそのまま再発生
        raise
    except Exception as e:
        logger.exception(f"Unexpected error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error generating route: {str(e)}")


# 実行ブロック
if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

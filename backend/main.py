from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import google.genai as genai
from dotenv import load_dotenv
import os
import json
import uvicorn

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
        response = client.models.generate_content(
            model="gemini-pro",
            contents=[prompt],
            generation_config={"response_mime_type": "application/json"}
        )
        
        # レスポンスのテキストを取得
        response_text = response.text
        
        # JSONをパース
        route_data = json.loads(response_text)
        
        # RouteResponseオブジェクトとして返す
        return RouteResponse(**route_data)
        
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=500, detail=f"Failed to parse JSON response: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating route: {str(e)}")

# 実行ブロック
if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

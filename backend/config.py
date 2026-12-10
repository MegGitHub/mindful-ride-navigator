"""環境変数から設定を読み込む。他のモジュールは環境変数を直接読まずにここから import する。"""

import os

from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
if not GEMINI_API_KEY:
    raise ValueError(
        "GEMINI_API_KEY is not set in environment variables.\n"
        "Please create a .env file in the backend directory with the following content:\n"
        "  GEMINI_API_KEY=your_api_key_here\n"
        "Get your API key from: https://aistudio.google.com/app/apikey"
    )

# 未設定なら CORS を全許可にする(main.py)
FRONTEND_URL = os.getenv("FRONTEND_URL")

PORT = int(os.getenv("PORT", 8000))

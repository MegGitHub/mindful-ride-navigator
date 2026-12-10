"""Gemini API の呼び出し(モデル選択・フォールバック・応答テキストの取り出し)。"""

import logging
import re

import google.genai as genai
from fastapi import HTTPException

from config import GEMINI_API_KEY

logger = logging.getLogger(__name__)

client = genai.Client(api_key=GEMINI_API_KEY)

# 最も安くて反応性が良いFlashモデルを優先順位で並べる(順序は AGENTS.md の規約で維持する)
FALLBACK_MODELS = (
    "gemini-2.5-flash",
    "gemini-flash-latest",
    "gemini-2.0-flash",
)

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

            priority_models = [m for m in FALLBACK_MODELS if m in all_model_names]
            for model_name in priority_models:
                logger.info(f"Found {model_name}")

            if priority_models:
                available_models = priority_models
                logger.info(f"Selected models (priority order): {available_models}")
            else:
                logger.warning("No preferred Flash models found, using fallback")
                available_models = list(FALLBACK_MODELS)

        except Exception as e:
            logger.warning(f"Failed to list models: {e}, using fallback models")
            logger.exception(e)
            available_models = list(FALLBACK_MODELS)
    return available_models


def _quota_error_message(retry_after_seconds: float | None) -> str:
    if retry_after_seconds:
        retry_minutes = int(retry_after_seconds / 60) + 1
        return (
            f"Gemini APIの利用制限に達しました。"
            f"約{retry_minutes}分後に再度お試しください。"
            f"（無料プランでは1日あたり20リクエストまで利用可能です）"
        )
    return (
        "Gemini APIの利用制限に達しました。"
        "しばらく時間をおいてから再度お試しください。"
        "（無料プランでは1日あたり20リクエストまで利用可能です）"
    )


def _extract_text(response) -> str | None:
    """SDK の応答形式の違いを吸収してテキストを取り出す"""
    if hasattr(response, "text") and response.text:
        return response.text
    if hasattr(response, "candidates") and response.candidates:
        # 代替のレスポンス形式を試す
        if hasattr(response.candidates[0], "content"):
            if hasattr(response.candidates[0].content, "parts"):
                if response.candidates[0].content.parts:
                    return response.candidates[0].content.parts[0].text
            elif hasattr(response.candidates[0].content, "text"):
                return response.candidates[0].content.text
        return None
    if hasattr(response, "result"):
        # 別のレスポンス形式
        if hasattr(response.result, "text"):
            return response.result.text
    return None


def generate_json_text(prompt: str) -> str:
    """モデルを優先順に試して JSON 形式の応答テキストを返す。失敗時は HTTPException を投げる"""
    logger.info("Calling Gemini API...")

    response = None
    last_error = None
    quota_exceeded = False
    retry_after_seconds = None

    for model_name in get_available_models():
        try:
            logger.info(f"Trying model: {model_name}")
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
                retry_match = re.search(r"retry in ([\d.]+)s", error_str, re.IGNORECASE)
                if retry_match:
                    retry_after_seconds = float(retry_match.group(1))

            last_error = model_err
            continue

    if response is None:
        logger.error(f"All models failed. Last error: {last_error}")
        if quota_exceeded:
            raise HTTPException(
                status_code=429, detail=_quota_error_message(retry_after_seconds)
            )
        raise HTTPException(
            status_code=500,
            detail="ルートの生成に失敗しました。しばらく時間をおいてから再度お試しください。",
        )

    logger.info("Received response from Gemini API")
    logger.debug(f"Response object type: {type(response)}")
    logger.debug(f"Response object attributes: {dir(response)}")

    response_text = _extract_text(response)
    if not response_text:
        logger.error(f"Invalid response from Gemini API. Response: {response}")
        logger.error(
            f"Response type: {type(response)}, dir: {[attr for attr in dir(response) if not attr.startswith('_')]}"
        )
        raise HTTPException(
            status_code=500,
            detail="Invalid response from Gemini API: Could not extract text from response",
        )

    logger.info(f"Response text: {response_text[:200]}...")  # 最初の200文字をログに記録
    return response_text

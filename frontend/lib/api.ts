import type { RouteRequest, RouteResponse } from "./types";

// APIのベースURLを環境変数から取得（デフォルトはローカル開発環境）
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

// バックエンドにルート生成を依頼する。失敗時はユーザー向けのメッセージを持つ Error を投げる
export async function generateRoute(request: RouteRequest): Promise<RouteResponse> {
  const response = await fetch(`${API_BASE_URL}/generate_route`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    // エラーレスポンスから詳細メッセージを取得
    let errorMessage = "ルートの生成に失敗しました";
    try {
      const errorData = await response.json();
      if (errorData.detail) {
        errorMessage = errorData.detail;
      }
    } catch {
      // JSONパースに失敗した場合はデフォルトメッセージを使用
    }
    throw new Error(errorMessage);
  }

  return response.json();
}

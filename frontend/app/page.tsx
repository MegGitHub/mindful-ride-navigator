"use client";

import { useState } from "react";

interface RouteResponse {
  title: string;
  description: string;
  estimated_duration: number;
  route_type: string;
  waypoints: string[];
}

export default function Home() {
  const [mood, setMood] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RouteResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateRoute = async () => {
    if (!mood.trim()) {
      setError("気分を入力してください");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("http://127.0.0.1:8000/generate_route", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ mood }),
      });

      if (!response.ok) {
        throw new Error("ルートの生成に失敗しました");
      }

      const data: RouteResponse = await response.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "エラーが発生しました");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-lavender-100 via-rose-100/50 to-peach-100/60 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        {/* Header */}
        <header className="text-center mb-12">
          <h1 className="text-4xl font-bold text-slate-800 dark:text-slate-100 mb-2">
            Mindful Ride Navigator
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            あなたの気分に寄り添うサイクリングルートを提案します
          </p>
        </header>

        {/* Input Area */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-8 mb-8 border border-stone-200 dark:border-slate-700">
          <label
            htmlFor="mood"
            className="block text-lg font-medium text-slate-700 dark:text-slate-200 mb-3"
          >
            今の気分を教えてください
          </label>
          <textarea
            id="mood"
            value={mood}
            onChange={(e) => setMood(e.target.value)}
            placeholder="例：海を見ながらゆっくり走りたい"
            className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent dark:bg-slate-700 dark:text-slate-100 resize-none"
            rows={4}
          />
          <button
            onClick={handleGenerateRoute}
            disabled={loading}
            className="mt-4 w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
          >
            {loading ? "生成中..." : "ルートを生成する"}
          </button>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-12 text-center border border-stone-200 dark:border-slate-700">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-slate-200 dark:border-slate-700 border-t-green-600 mb-4"></div>
            <p className="text-slate-600 dark:text-slate-400 text-lg">
              AIがルートを考案中...
            </p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl p-6 text-center">
            <p className="text-amber-800 dark:text-amber-200">{error}</p>
          </div>
        )}

        {/* Result Display */}
        {result && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-8 space-y-6 border border-stone-200 dark:border-slate-700">
            <div className="border-b border-slate-200 dark:border-slate-700 pb-4">
              <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2">
                {result.title}
              </h2>
              <div className="flex flex-wrap gap-3 text-sm">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800">
                  <svg
                    className="w-4 h-4 mr-1"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  約{result.estimated_duration}分
                </span>
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  <svg
                    className="w-4 h-4 mr-1"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                    />
                  </svg>
                  {result.route_type}
                </span>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-2">
                提案理由
              </h3>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                {result.description}
              </p>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-3">
                経由地
              </h3>
              <ol className="space-y-2">
                {result.waypoints.map((waypoint, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-3 text-slate-700 dark:text-slate-300"
                  >
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-gradient-to-br from-green-600 to-emerald-600 text-white text-sm font-semibold flex items-center justify-center shadow-sm">
                      {index + 1}
                    </span>
                    <span className="pt-0.5">{waypoint}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

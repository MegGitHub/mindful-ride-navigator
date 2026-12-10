"use client";

import { useState } from "react";
import OptionSelector from "../components/OptionSelector";
import RouteResult from "../components/RouteResult";
import { generateRoute } from "../lib/api";
import { downloadGpx, selectGpxData } from "../lib/gpx";
import { distanceOptions, durationOptions, purposeOptions } from "../lib/routeOptions";
import type { LatLng, RouteResponse } from "../lib/types";

export default function Home() {
  const [mood, setMood] = useState("");
  const [location, setLocation] = useState("");
  const [distance, setDistance] = useState<string | null>(null);
  const [duration, setDuration] = useState<string | null>(null);
  const [purpose, setPurpose] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RouteResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [routeCoordinates, setRouteCoordinates] = useState<LatLng[]>([]);

  const handleGenerateRoute = async () => {
    if (!location.trim()) {
      setError("場所を入力してください");
      return;
    }

    if (!mood.trim()) {
      setError("今の気分を入力してください");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await generateRoute({
        mood: mood.trim(),
        location: location.trim(),
        distance: distance || undefined,
        duration: duration || undefined,
        purpose: purpose || undefined,
      });
      setResult(data);
      // ルート座標をリセット（新しいルートが生成されたため）
      setRouteCoordinates([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "エラーが発生しました");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadGPX = () => {
    if (!result) {
      setError("ルートデータが利用できません");
      return;
    }

    try {
      downloadGpx(selectGpxData(result, routeCoordinates), result.title);
    } catch {
      setError("GPXファイルのダウンロードに失敗しました");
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
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-8 mb-8 border border-stone-200 dark:border-slate-700 space-y-8">
          {/* Location Input */}
          <div>
            <label
              htmlFor="location"
              className="block text-lg font-medium text-slate-700 dark:text-slate-200 mb-3"
            >
              どこから走りますか？
            </label>
            <input
              id="location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="例：代々木公園、自宅、渋谷駅"
              className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent dark:bg-slate-700 dark:text-slate-100"
            />
          </div>

          {/* Mood Input */}
          <div>
            <label
              htmlFor="mood"
              className="block text-base font-medium text-slate-700 dark:text-slate-200 mb-3"
            >
              今の気分を教えてください
            </label>
            <textarea
              id="mood"
              value={mood}
              onChange={(e) => setMood(e.target.value)}
              placeholder="例：海を見ながらゆっくり走りたい、リフレッシュしたい"
              className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent dark:bg-slate-700 dark:text-slate-100 resize-none"
              rows={3}
            />
          </div>

          <OptionSelector
            label="距離感（任意）"
            options={distanceOptions}
            selected={distance}
            onChange={setDistance}
          />
          <OptionSelector
            label="時間（任意）"
            options={durationOptions}
            selected={duration}
            onChange={setDuration}
          />
          <OptionSelector
            label="目的（任意）"
            options={purposeOptions}
            selected={purpose}
            onChange={setPurpose}
          />

          {/* Generate Button */}
          <button
            onClick={handleGenerateRoute}
            disabled={loading}
            className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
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
          <RouteResult
            result={result}
            onRouteChange={setRouteCoordinates}
            onDownloadGpx={handleDownloadGPX}
          />
        )}
      </div>
    </div>
  );
}

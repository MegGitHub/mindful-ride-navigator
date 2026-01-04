"use client";

import { useState } from "react";
import dynamic from "next/dynamic";

// APIのベースURLを環境変数から取得（デフォルトはローカル開発環境）
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

interface Waypoint {
  name: string;
  latitude: number;
  longitude: number;
}

interface RouteResponse {
  title: string;
  description: string;
  estimated_duration: number;
  route_type: string;
  waypoints: Waypoint[];
  gpx_data?: string;
}

// Leafletはサーバーサイドで動かないため、Dynamic Importでssr: falseを指定
const Map = dynamic(() => import("../components/Map"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[400px] rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
      <div className="text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-slate-300 dark:border-slate-600 border-t-green-600 mb-2"></div>
        <p className="text-slate-600 dark:text-slate-400">地図を読み込み中...</p>
      </div>
    </div>
  ),
});

export default function Home() {
  const [mood, setMood] = useState("");
  const [location, setLocation] = useState("");
  const [distance, setDistance] = useState<string | null>(null);
  const [duration, setDuration] = useState<string | null>(null);
  const [purpose, setPurpose] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RouteResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [routeCoordinates, setRouteCoordinates] = useState<[number, number][]>([]);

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
      const response = await fetch(`${API_BASE_URL}/generate_route`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          mood: mood.trim(),
          location: location.trim(),
          distance: distance || undefined,
          duration: duration || undefined,
          purpose: purpose || undefined,
        }),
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

      const data: RouteResponse = await response.json();
      setResult(data);
      // ルート座標をリセット（新しいルートが生成されたため）
      setRouteCoordinates([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "エラーが発生しました");
    } finally {
      setLoading(false);
    }
  };

  const distanceOptions = [
    { label: "サクッと", value: "short" },
    { label: "ほどよく", value: "medium" },
    { label: "ガッツリ", value: "long" },
  ];

  const durationOptions = [
    { label: "30分", value: "30min" },
    { label: "1時間", value: "1h" },
    { label: "半日", value: "half_day" },
  ];

  const purposeOptions = [
    { label: "リフレッシュ", value: "refresh" },
    { label: "ストレス解消", value: "meditation" },
    { label: "観光", value: "sightseeing" },
    { label: "自然を感じる", value: "nature" },
    { label: "フィットネス", value: "fitness" },
  ];

  // GPXデータを生成する関数（詳細なルート座標を使用）
  const generateGPXFromRoute = (
    coordinates: [number, number][],
    waypoints: Waypoint[],
    title: string
  ): string => {
    // GPX XMLを生成
    let gpx = '<?xml version="1.0" encoding="UTF-8"?>\n';
    gpx += '<gpx version="1.1" creator="Mindful Ride Navigator">\n';
    gpx += `  <metadata>\n`;
    gpx += `    <name>${title}</name>\n`;
    gpx += `  </metadata>\n`;
    
    // トラックを作成
    gpx += `  <trk>\n`;
    gpx += `    <name>${title}</name>\n`;
    gpx += `    <trkseg>\n`;
    
    // 詳細なルート座標をトラックポイントとして追加
    coordinates.forEach(([lat, lon]) => {
      gpx += `      <trkpt lat="${lat}" lon="${lon}">\n`;
      gpx += `      </trkpt>\n`;
    });
    
    gpx += `    </trkseg>\n`;
    gpx += `  </trk>\n`;
    
    // 経由地をウェイポイントとして追加
    waypoints.forEach((waypoint) => {
      gpx += `  <wpt lat="${waypoint.latitude}" lon="${waypoint.longitude}">\n`;
      gpx += `    <name>${waypoint.name}</name>\n`;
      gpx += `  </wpt>\n`;
    });
    
    gpx += '</gpx>';
    return gpx;
  };

  const handleDownloadGPX = () => {
    if (!result) {
      setError("ルートデータが利用できません");
      return;
    }

    try {
      let gpxData: string;
      
      // 詳細なルート座標が利用可能な場合はそれを使用、そうでなければバックエンドのGPXデータを使用
      if (routeCoordinates.length > 0) {
        // 地図で表示されている詳細なルートからGPXを生成
        gpxData = generateGPXFromRoute(
          routeCoordinates,
          result.waypoints,
          result.title
        );
      } else if (result.gpx_data) {
        // フォールバック: バックエンドから取得したGPXデータを使用
        gpxData = result.gpx_data;
      } else {
        // 最後のフォールバック: waypointsから直接GPXを生成
        const fallbackCoordinates: [number, number][] = result.waypoints.map(
          (wp) => [wp.latitude, wp.longitude]
        );
        gpxData = generateGPXFromRoute(
          fallbackCoordinates,
          result.waypoints,
          result.title
        );
      }

      // GPXデータをBlobに変換
      const blob = new Blob([gpxData], { type: "application/gpx+xml" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${result.title.replace(/\s+/g, "_")}.gpx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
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

          {/* Distance Selection */}
          <div>
            <label className="block text-base font-medium text-slate-700 dark:text-slate-200 mb-3">
              距離感（任意）
            </label>
            <div className="flex flex-wrap gap-3">
              {distanceOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() =>
                    setDistance(distance === option.value ? null : option.value)
                  }
                  className={`px-5 py-2.5 rounded-full font-medium transition-all duration-200 ${
                    distance === option.value
                      ? "bg-green-600 text-white shadow-md"
                      : "bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Duration Selection */}
          <div>
            <label className="block text-base font-medium text-slate-700 dark:text-slate-200 mb-3">
              時間（任意）
            </label>
            <div className="flex flex-wrap gap-3">
              {durationOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() =>
                    setDuration(duration === option.value ? null : option.value)
                  }
                  className={`px-5 py-2.5 rounded-full font-medium transition-all duration-200 ${
                    duration === option.value
                      ? "bg-green-600 text-white shadow-md"
                      : "bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Purpose Selection */}
          <div>
            <label className="block text-base font-medium text-slate-700 dark:text-slate-200 mb-3">
              目的（任意）
            </label>
            <div className="flex flex-wrap gap-3">
              {purposeOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() =>
                    setPurpose(purpose === option.value ? null : option.value)
                  }
                  className={`px-5 py-2.5 rounded-full font-medium transition-all duration-200 ${
                    purpose === option.value
                      ? "bg-green-600 text-white shadow-md"
                      : "bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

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
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-8 space-y-6 border border-stone-200 dark:border-slate-700">
            {/* タイトル */}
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

            {/* 地図 */}
            <div>
              <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-3">
                ルートマップ
              </h3>
              <Map 
                waypoints={result.waypoints} 
                onRouteChange={setRouteCoordinates}
              />
            </div>

            {/* 提案理由 */}
            <div>
              <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-2">
                提案理由
              </h3>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                {result.description}
              </p>
            </div>

            {/* GPXダウンロードボタン */}
            {result.gpx_data && (
              <div className="flex justify-center">
                <button
                  onClick={handleDownloadGPX}
                  className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  GPXをダウンロード
                </button>
              </div>
            )}

            {/* 経由地 */}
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
                    <span className="pt-0.5">{waypoint.name}</span>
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

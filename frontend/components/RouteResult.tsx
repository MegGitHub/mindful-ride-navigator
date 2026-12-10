"use client";

import dynamic from "next/dynamic";
import type { LatLng, RouteResponse } from "../lib/types";

// Leafletはサーバーサイドで動かないため、Dynamic Importでssr: falseを指定
const Map = dynamic(() => import("./Map"), {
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

interface RouteResultProps {
  result: RouteResponse;
  onRouteChange: (routeCoordinates: LatLng[]) => void;
  onDownloadGpx: () => void;
}

// 生成されたルートの表示(タイトル・地図・提案理由・GPX ダウンロード・経由地)
export default function RouteResult({ result, onRouteChange, onDownloadGpx }: RouteResultProps) {
  return (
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
        <Map waypoints={result.waypoints} onRouteChange={onRouteChange} />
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
            onClick={onDownloadGpx}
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
  );
}

import type { LatLng, RouteResponse, Waypoint } from "./types";

// ルート座標と経由地から GPX(XML 文字列)を生成する
function buildGpx(coordinates: LatLng[], waypoints: Waypoint[], title: string): string {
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

  gpx += "</gpx>";
  return gpx;
}

// ダウンロードする GPX を選ぶ。地図の詳細ルート → バックエンドの GPX → 経由地の直線、の順に使う
export function selectGpxData(result: RouteResponse, routeCoordinates: LatLng[]): string {
  if (routeCoordinates.length > 0) {
    return buildGpx(routeCoordinates, result.waypoints, result.title);
  }
  if (result.gpx_data) {
    return result.gpx_data;
  }
  const fallbackCoordinates: LatLng[] = result.waypoints.map((wp) => [wp.latitude, wp.longitude]);
  return buildGpx(fallbackCoordinates, result.waypoints, result.title);
}

// GPX をファイルとしてブラウザにダウンロードさせる
export function downloadGpx(gpxData: string, title: string): void {
  const blob = new Blob([gpxData], { type: "application/gpx+xml" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${title.replace(/\s+/g, "_")}.gpx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

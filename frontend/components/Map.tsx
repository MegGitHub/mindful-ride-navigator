'use client';

import { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Next.jsでの画像パス問題を回避するためのマーカーアイコン設定
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface Waypoint {
  name: string;
  latitude: number;
  longitude: number;
}

interface MapProps {
  waypoints: Waypoint[];
  onRouteChange?: (routeCoordinates: [number, number][]) => void;
}

// 地図の表示範囲を自動調整するコンポーネント
function FitBounds({ waypoints }: { waypoints: Waypoint[] }) {
  const map = useMap();

  useEffect(() => {
    if (waypoints.length === 0) return;

    if (waypoints.length === 1) {
      // 単一のポイントの場合は中心にズーム
      map.setView([waypoints[0].latitude, waypoints[0].longitude], 13);
      return;
    }

    // 複数のポイントがある場合は bounds を計算
    const bounds = L.latLngBounds(
      waypoints.map((wp) => [wp.latitude, wp.longitude])
    );
    map.fitBounds(bounds, { padding: [50, 50] });
  }, [map, waypoints]);

  return null;
}

export default function Map({ waypoints, onRouteChange }: MapProps) {
  const [routeCoordinates, setRouteCoordinates] = useState<[number, number][]>([]);
  const [isLoadingRoute, setIsLoadingRoute] = useState(false);

  // Polyline用の座標配列を生成（フォールバック用）
  const polylinePositions = useMemo(
    () => waypoints.map((wp) => [wp.latitude, wp.longitude] as [number, number]),
    [waypoints]
  );

  // OSRM APIを使って実際のルートを取得
  useEffect(() => {
    if (waypoints.length < 2) {
      setRouteCoordinates([]);
      // waypointsが1つの場合でも、その座標を通知
      if (waypoints.length === 1 && onRouteChange) {
        onRouteChange([[waypoints[0].latitude, waypoints[0].longitude]]);
      } else if (onRouteChange) {
        onRouteChange([]);
      }
      return;
    }

    const fetchRoute = async () => {
      setIsLoadingRoute(true);
      try {
        // 座標を lon,lat 形式でセミコロン区切りに変換
        const coordinates = waypoints
          .map((wp) => `${wp.longitude},${wp.latitude}`)
          .join(';');

        const url = `https://router.project-osrm.org/route/v1/bicycling/${coordinates}?overview=full&geometries=geojson`;
        
        const response = await fetch(url);
        
        if (!response.ok) {
          throw new Error('OSRM API request failed');
        }

        const data = await response.json();

        if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
          // GeoJSONの座標を取得 (形式: [lon, lat])
          const geoJsonCoordinates = data.routes[0].geometry.coordinates;
          
          // Leaflet用に [lat, lon] に変換
          const leafletCoordinates: [number, number][] = geoJsonCoordinates.map(
            (coord: [number, number]) => [coord[1], coord[0]]
          );
          
          setRouteCoordinates(leafletCoordinates);
          // 親コンポーネントにルート座標を通知
          if (onRouteChange) {
            onRouteChange(leafletCoordinates);
          }
        } else {
          // APIからルートが取得できなかった場合はフォールバック
          console.warn('No route found from OSRM, using fallback');
          setRouteCoordinates(polylinePositions);
          // 親コンポーネントにフォールバックルートを通知
          if (onRouteChange) {
            onRouteChange(polylinePositions);
          }
        }
      } catch (error) {
        console.error('Error fetching route from OSRM:', error);
        // エラー時はフォールバック（直線ルート）を使用
        setRouteCoordinates(polylinePositions);
        // 親コンポーネントにフォールバックルートを通知
        if (onRouteChange) {
          onRouteChange(polylinePositions);
        }
      } finally {
        setIsLoadingRoute(false);
      }
    };

    fetchRoute();
  }, [waypoints, polylinePositions, onRouteChange]);

  // デフォルトの中心位置（waypoints がない場合）
  const defaultCenter: [number, number] = [35.6812, 139.7671]; // 東京駅

  // 表示するルート座標を決定（OSRM取得中はフォールバック、取得後は詳細ルート）
  const displayRoute = routeCoordinates.length > 0 ? routeCoordinates : polylinePositions;

  return (
    <div className="w-full h-[400px] rounded-lg overflow-hidden">
      <MapContainer
        center={waypoints.length > 0 ? [waypoints[0].latitude, waypoints[0].longitude] : defaultCenter}
        zoom={13}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds waypoints={waypoints} />
        
        {/* マーカーを表示 */}
        {waypoints.map((waypoint, index) => (
          <Marker
            key={index}
            position={[waypoint.latitude, waypoint.longitude]}
          >
            <Popup>
              <div>{String(waypoint.name || `地点 ${index + 1}`)}</div>
            </Popup>
          </Marker>
        ))}

        {/* マーカーを結ぶ線を描画（実際の道路ルート） */}
        {waypoints.length > 1 && displayRoute.length > 0 && (
          <Polyline
            positions={displayRoute}
            pathOptions={{ 
              color: '#2563eb', 
              weight: 5,
              opacity: 0.8
            }}
          />
        )}
      </MapContainer>
    </div>
  );
}

// バックエンド(backend/schemas.py)の API と対応する型

export interface Waypoint {
  name: string;
  latitude: number;
  longitude: number;
}

export interface RouteRequest {
  mood: string;
  location: string;
  distance?: string;
  duration?: string;
  purpose?: string;
}

export interface RouteResponse {
  title: string;
  description: string;
  estimated_duration: number;
  route_type: string;
  waypoints: Waypoint[];
  gpx_data?: string;
}

// [緯度, 経度]
export type LatLng = [number, number];

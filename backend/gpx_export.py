"""経由地から GPX を生成する。"""

import gpxpy
import gpxpy.gpx

from schemas import Waypoint


def generate_gpx(waypoints: list[Waypoint], route_title: str) -> str:
    """経由地リストからGPXデータ(XML文字列)を生成"""
    gpx = gpxpy.gpx.GPX()

    # GPXトラックを作成
    gpx_track = gpxpy.gpx.GPXTrack()
    gpx_track.name = route_title
    gpx.tracks.append(gpx_track)

    # トラックセグメントを作成
    gpx_segment = gpxpy.gpx.GPXTrackSegment()
    gpx_track.segments.append(gpx_segment)

    # 各経由地をトラックポイントとして追加
    for waypoint in waypoints:
        gpx_segment.points.append(
            gpxpy.gpx.GPXTrackPoint(
                latitude=waypoint.latitude,
                longitude=waypoint.longitude,
                name=waypoint.name,
            )
        )

    # GPXをXML文字列として返す
    return gpx.to_xml()

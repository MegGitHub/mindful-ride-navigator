"""API のリクエストとレスポンスの型(frontend/lib/types.ts と対応)。"""

from pydantic import BaseModel


class MoodRequest(BaseModel):
    mood: str
    location: str
    distance: str | None = None
    duration: str | None = None
    purpose: str | None = None


class Waypoint(BaseModel):
    name: str
    latitude: float
    longitude: float


class RouteResponse(BaseModel):
    title: str
    description: str
    estimated_duration: int
    route_type: str
    waypoints: list[Waypoint]
    gpx_data: str

"""vulture が誤検出する名前の許可リスト。

レスポンスの項目は FastAPI が JSON 化するときに読むため、コード上の参照が無くても使われている。
"""

from schemas import RouteResponse

RouteResponse.title
RouteResponse.description
RouteResponse.estimated_duration
RouteResponse.route_type

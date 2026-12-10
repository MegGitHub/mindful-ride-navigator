"""ユーザーの条件から Gemini に渡すプロンプトを組み立てる。

距離・時間・目的のキーは frontend/lib/routeOptions.ts の value と一致させる。
"""

from schemas import MoodRequest


def build_prompt(request: MoodRequest) -> str:
    """ユーザーの気分と条件から、ルート提案用のプロンプトを生成"""
    prompt = f"""
あなたはサイクリングルート提案AIです。ユーザーの気分と条件に基づいて最適なサイクリングルートを提案してください。

【重要】以下の条件を必ず守ってください：
1. **location（{request.location}）を必ずルートの出発点または中心地として扱ってください**
2. この場所から実際にアクセス可能な、現実的なサイクリングルートを提案してください
3. 指定された場所が曖昧な場合でも、その周辺の最適なスポットを推測して提案してください
4. **各経由地について、必ず具体的な緯度(latitude)と経度(longitude)を推測して含めてください**
5. **座標は{request.location}周辺の実在する場所の正確な座標を推測してください**

ユーザーの条件:
- 気分: {request.mood}
- 場所: {request.location} （この場所を中心にルートを作成してください）
"""

    # 距離感の指定がある場合
    if request.distance:
        distance_guidance = {
            "short": "短距離（5-10km程度）で、気軽に楽しめるルート",
            "medium": "中距離（10-20km程度）で、適度な運動になるルート",
            "long": "長距離（20km以上）で、しっかりとしたサイクリングを楽しめるルート",
        }
        guidance = distance_guidance.get(
            request.distance, f"距離感: {request.distance}"
        )
        prompt += f"- 距離: {guidance}\n"

    # 所要時間の指定がある場合
    if request.duration:
        duration_guidance = {
            "30min": "30分程度で完走できる短めのルート",
            "1h": "1時間程度で楽しめるルート",
            "half_day": "半日（2-3時間）かけてゆっくり楽しめるルート",
        }
        guidance = duration_guidance.get(
            request.duration, f"所要時間: {request.duration}"
        )
        prompt += f"- 時間: {guidance}\n"

    # 目的の指定がある場合
    if request.purpose:
        purpose_guidance = {
            "refresh": "リフレッシュを目的とした、開放的で気持ちの良いルート。自然や景色を楽しめる場所を重視してください",
            "meditation": "瞑想的な体験を目的とした、静かで落ち着いた雰囲気のルート。心を落ち着けられる場所を選んでください",
            "sightseeing": "観光を目的とした、見どころの多いルート。文化的・歴史的スポットを含めてください",
            "nature": "自然を感じることを目的とした、緑豊かな公園や川沿い、森林など自然環境に囲まれたルート。四季の移ろいや野鳥のさえずり、木々の香りなど、五感で自然を体感できる場所を選んでください",
            "fitness": "フィットネスを目的とした、体力向上や健康維持に適したルート。適度な負荷がかかる道を選び、カロリー消費や心肺機能の向上を意識したコース設定にしてください",
        }
        guidance = purpose_guidance.get(request.purpose, f"目的: {request.purpose}")
        prompt += f"- 目的: {guidance}\n"

    # NOTE: この部分は f-string ではないため {request.location} が文字のまま送られる(既存の挙動を維持。修正は別 Issue)
    prompt += """
以下のJSON形式で必ず出力してください:
{
    "title": "ルート名（場所名を含めてください）",
    "description": "提案理由と詳細な説明（指定された場所を中心としたルートであることを明記し、気分・距離・時間・目的に合わせた内容にしてください）",
    "estimated_duration": 所要時間(分単位の整数、指定された時間を考慮してください),
    "route_type": "ルートタイプ(例: Nature, City, Coastal, Mountain)",
    "waypoints": [
        {
            "name": "経由地1（具体的な場所名、日本語のみ）",
            "latitude": 緯度(float型、例: 35.6812),
            "longitude": 経度(float型、例: 139.7671)
        },
        {
            "name": "経由地2（具体的な場所名、日本語のみ）",
            "latitude": 緯度(float型),
            "longitude": 経度(float型)
        },
        {
            "name": "経由地3（具体的な場所名、日本語のみ）",
            "latitude": 緯度(float型),
            "longitude": 経度(float型)
        }
    ]
}

【重要な注意事項】:
- 必ずJSON形式のみで出力し、他の説明文は含めないでください
- waypointsには、指定された場所（{request.location}）周辺の実在する具体的なスポット名を含めてください
- 各waypointの"name"は日本語のみで記載し、英語表記や括弧書きの英語は一切含めないでください
  例: "明治神宮前駅"（正しい）、"明治神宮前駅 (Meiji Jingu Mae Station)"（間違い）
- **各waypointには必ず"latitude"と"longitude"を含めてください（必須）**
- **座標は{request.location}周辺の実在する場所の正確な座標を推測して記載してください**
- 緯度・経度は小数点以下4桁程度の精度で記載してください（例: 35.6812, 139.7671）
"""
    return prompt

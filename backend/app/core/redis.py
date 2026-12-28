import json
from typing import Optional, Dict, Any, List
import redis.asyncio as aioredis
from backend.app.core.config import settings

redis_client: Optional[aioredis.Redis] = None

async def get_redis() -> aioredis.Redis:
    global redis_client
    if redis_client is None:
        redis_client = aioredis.from_url(
            settings.REDIS_URL,
            encoding="utf-8",
            decode_responses=True
        )
    return redis_client

async def close_redis():
    global redis_client
    if redis_client is not None:
        await redis_client.close()
        redis_client = None

# Driver Geo Tracking Keys
DRIVER_GEO_KEY = "voltride:driver_geo"
DRIVER_STATUS_KEY_PREFIX = "voltride:driver_status:"

async def update_driver_location(driver_id: str, lat: float, lng: float, meta: Dict[str, Any]):
    r = await get_redis()
    # PostGIS/Redis GEOADD: member, lng, lat
    await r.geoadd(DRIVER_GEO_KEY, (lng, lat, driver_id))
    await r.set(f"{DRIVER_STATUS_KEY_PREFIX}{driver_id}", json.dumps(meta), ex=300) # 5 min freshness

async def get_nearby_driver_ids(lat: float, lng: float, radius_km: float = 5.0) -> List[str]:
    r = await get_redis()
    # GEORADIUS: longitude, latitude, radius, unit
    try:
        results = await r.georadius(DRIVER_GEO_KEY, lng, lat, radius_km, unit="km")
        return [str(d) for d in results]
    except Exception:
        return []

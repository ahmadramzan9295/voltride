import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.app.core.config import settings
from backend.app.core.database import engine, Base, AsyncSessionLocal
from backend.app.core.redis import get_redis, close_redis
from backend.app.api.v1.auth import router as auth_router
from backend.app.api.v1.fare import router as fare_router
from backend.app.api.v1.drivers import router as drivers_router
from backend.app.api.v1.rides import router as rides_router
from backend.app.api.v1.admin import router as admin_router
from backend.app.api.v1.safety import router as safety_router
from backend.app.api.v1.ws import router as ws_router

# Import all models to ensure registration with Base metadata
import backend.app.models

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Create tables in development if not exist
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    # Seed initial Lahore pilot data if needed
    try:
        from backend.app.seed import seed_initial_data
        async with AsyncSessionLocal() as session:
            await seed_initial_data(session)
    except Exception as e:
        print(f"Seed note: {e}")

    yield

    # Shutdown
    await close_redis()

app = FastAPI(
    title="VoltRide API",
    description="Pakistan Electric Bike Ride-Hailing Platform API (Lahore Pilot)",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict to configured domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API v1 routes
app.include_router(auth_router, prefix="/api/v1")
app.include_router(fare_router, prefix="/api/v1")
app.include_router(drivers_router, prefix="/api/v1")
app.include_router(rides_router, prefix="/api/v1")
app.include_router(admin_router, prefix="/api/v1")
app.include_router(safety_router, prefix="/api/v1")
app.include_router(ws_router)

@app.get("/health")
async def health_check():
    redis_ok = False
    try:
        r = await get_redis()
        redis_ok = await r.ping()
    except Exception:
        pass

    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "environment": settings.APP_ENV,
        "city": settings.DEFAULT_CITY,
        "currency": settings.DEFAULT_CURRENCY,
        "redis_connected": redis_ok
    }

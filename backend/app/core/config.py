import secrets
import os
from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    APP_ENV: str = "development"
    APP_NAME: str = "VoltRide"
    APP_BASE_URL: str = "http://localhost:3000"
    API_BASE_URL: str = "http://localhost:8000"

    # Database
    POSTGRES_USER: str = "voltride"
    POSTGRES_PASSWORD: str = "voltride_secret"
    POSTGRES_DB: str = "voltride_db"
    POSTGRES_PORT: int = 5432
    DATABASE_URL: str = "postgresql+asyncpg://voltride:voltride_secret@localhost:5432/voltride_db"
    DATABASE_SYNC_URL: str = "postgresql+psycopg2://voltride:voltride_secret@localhost:5432/voltride_db"
    REDIS_URL: str = "redis://localhost:6379/0"

    # Security
    JWT_SECRET_KEY: str = secrets.token_urlsafe(48)
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # Pakistan operational settings
    DEFAULT_CITY: str = "Lahore"
    DEFAULT_CURRENCY: str = "PKR"
    DEFAULT_PHONE_PREFIX: str = "+92"
    DEFAULT_TIMEZONE: str = "Asia/Karachi"

    # Default Lahore EV Bike Pricing Parameters (Hyper-affordable vs Petrol)
    BASE_FARE_PKR: float = 50.0
    PER_KM_RATE_PKR: float = 22.0
    PER_MIN_RATE_PKR: float = 2.5
    MIN_FARE_PKR: float = 80.0
    PLATFORM_COMMISSION_PERCENT: float = 10.0
    NEGOTIATION_MIN_DISCOUNT_PERCENT: float = 25.0 # Max passenger discount
    NEGOTIATION_MAX_SURCHARGE_PERCENT: float = 40.0 # Max passenger offer

    # Integration modes
    OTP_PROVIDER: str = "mock"
    MAPS_PROVIDER: str = "openstreetmap"
    PAYMENT_PROVIDER: str = "cash_first"

    class Config:
        env_file = ".env"
        extra = "allow"

settings = Settings()

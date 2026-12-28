import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Float, Integer
from sqlalchemy.orm import relationship
from backend.app.core.database import Base

class City(Base):
    __tablename__ = "cities"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(50), unique=True, nullable=False) # e.g. Lahore, Karachi, Islamabad
    code = Column(String(10), unique=True, nullable=False) # LHE, KHI, ISB
    is_active = Column(Boolean, default=True, nullable=False)
    center_lat = Column(Float, nullable=False, default=31.5204) # Lahore
    center_lng = Column(Float, nullable=False, default=74.3587)
    radius_km = Column(Float, default=30.0, nullable=False)

    zones = relationship("ServiceZone", back_populates="city", cascade="all, delete-orphan")
    pricing_rules = relationship("PricingRule", back_populates="city", cascade="all, delete-orphan")

class ServiceZone(Base):
    __tablename__ = "service_zones"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    city_id = Column(String(36), ForeignKey("cities.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(100), nullable=False) # e.g. Gulberg, DHA, Johar Town, Model Town
    is_active = Column(Boolean, default=True, nullable=False)
    center_lat = Column(Float, nullable=False)
    center_lng = Column(Float, nullable=False)
    radius_km = Column(Float, default=5.0, nullable=False)

    city = relationship("City", back_populates="zones")

class PricingRule(Base):
    __tablename__ = "pricing_rules"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    city_id = Column(String(36), ForeignKey("cities.id", ondelete="CASCADE"), nullable=False)
    base_fare_pkr = Column(Float, default=50.0, nullable=False)
    per_km_rate_pkr = Column(Float, default=22.0, nullable=False)
    per_min_rate_pkr = Column(Float, default=2.5, nullable=False)
    min_fare_pkr = Column(Float, default=80.0, nullable=False)
    commission_percent = Column(Float, default=10.0, nullable=False)
    min_passenger_offer_percent = Column(Float, default=75.0, nullable=False) # Can offer 25% below suggested
    max_passenger_offer_percent = Column(Float, default=140.0, nullable=False) # Can offer up to 40% above suggested
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    city = relationship("City", back_populates="pricing_rules")

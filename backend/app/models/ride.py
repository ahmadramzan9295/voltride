import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Float, Integer, Text, JSON
from sqlalchemy.orm import relationship
from backend.app.core.database import Base

class RideRequest(Base):
    __tablename__ = "ride_requests"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    passenger_id = Column(String(36), ForeignKey("passenger_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    
    pickup_address = Column(String(255), nullable=False)
    pickup_lat = Column(Float, nullable=False)
    pickup_lng = Column(Float, nullable=False)
    
    dropoff_address = Column(String(255), nullable=False)
    dropoff_lat = Column(Float, nullable=False)
    dropoff_lng = Column(Float, nullable=False)
    
    estimated_distance_km = Column(Float, nullable=False)
    estimated_duration_minutes = Column(Float, nullable=False)
    recommended_fare_pkr = Column(Float, nullable=False)
    passenger_offer_fare_pkr = Column(Float, nullable=False)
    
    # Payment method selected: cash, jazzcash, easypaisa
    payment_method = Column(String(20), default="cash", nullable=False)
    pickup_pin = Column(String(4), nullable=False) # 4-digit OTP
    
    status = Column(String(30), default="requested", nullable=False, index=True)
    notes = Column(Text, nullable=True)
    city = Column(String(50), default="Lahore", nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)

    offers = relationship("RideOffer", back_populates="ride_request", cascade="all, delete-orphan")
    ride = relationship("Ride", back_populates="request", uselist=False)

class RideOffer(Base):
    __tablename__ = "ride_offers"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    ride_request_id = Column(String(36), ForeignKey("ride_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    driver_id = Column(String(36), ForeignKey("driver_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    vehicle_id = Column(String(36), ForeignKey("electric_vehicles.id"), nullable=False)
    
    offered_fare_pkr = Column(Float, nullable=False)
    eta_minutes = Column(Float, nullable=False)
    distance_to_pickup_km = Column(Float, nullable=False)
    status = Column(String(20), default="submitted", nullable=False, index=True)
    
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)

    ride_request = relationship("RideRequest", back_populates="offers")

class Ride(Base):
    __tablename__ = "rides"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    request_id = Column(String(36), ForeignKey("ride_requests.id"), unique=True, nullable=False)
    passenger_id = Column(String(36), ForeignKey("passenger_profiles.id"), nullable=False, index=True)
    driver_id = Column(String(36), ForeignKey("driver_profiles.id"), nullable=False, index=True)
    vehicle_id = Column(String(36), ForeignKey("electric_vehicles.id"), nullable=False)
    
    final_agreed_fare_pkr = Column(Float, nullable=False)
    platform_commission_pkr = Column(Float, nullable=False)
    driver_net_earnings_pkr = Column(Float, nullable=False)
    
    status = Column(String(30), default="driver_confirmed", nullable=False, index=True)
    
    # Supported: cash, jazzcash, easypaisa
    payment_method = Column(String(20), default="cash", nullable=False)
    payment_status = Column(String(20), default="pending", nullable=False)
    
    # Real-time Live GPS Tracking of Driver AND Passenger
    driver_lat = Column(Float, nullable=True)
    driver_lng = Column(Float, nullable=True)
    driver_speed_kmh = Column(Float, nullable=True)
    driver_bearing = Column(Float, nullable=True)
    
    passenger_lat = Column(Float, nullable=True)
    passenger_lng = Column(Float, nullable=True)
    last_telemetry_at = Column(DateTime(timezone=True), nullable=True)
    
    confirmed_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    driver_arrived_at = Column(DateTime(timezone=True), nullable=True)
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    cancelled_at = Column(DateTime(timezone=True), nullable=True)
    cancellation_reason = Column(Text, nullable=True)
    
    passenger_rating = Column(Integer, nullable=True)
    passenger_feedback = Column(Text, nullable=True)

    request = relationship("RideRequest", back_populates="ride")
    status_events = relationship("RideStatusEvent", back_populates="ride", cascade="all, delete-orphan")

class RideStatusEvent(Base):
    __tablename__ = "ride_status_events"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    ride_id = Column(String(36), ForeignKey("rides.id", ondelete="CASCADE"), nullable=False, index=True)
    from_status = Column(String(30), nullable=True)
    to_status = Column(String(30), nullable=False)
    actor_type = Column(String(20), nullable=False)
    actor_id = Column(String(36), nullable=False)
    metadata_json = Column(JSON, nullable=True)
    timestamp = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    ride = relationship("Ride", back_populates="status_events")

import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Float, Integer
from sqlalchemy.orm import relationship
from backend.app.core.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    phone_number = Column(String(20), unique=True, nullable=True, index=True)
    email = Column(String(120), unique=True, nullable=True, index=True)
    full_name = Column(String(100), nullable=False)
    role = Column(String(20), nullable=False, default="passenger") # passenger, driver, admin, ops
    language = Column(String(5), nullable=False, default="en") # en, ur
    city = Column(String(50), nullable=False, default="Lahore")
    is_active = Column(Boolean, default=True, nullable=False)
    is_phone_verified = Column(Boolean, default=False, nullable=False)
    is_email_verified = Column(Boolean, default=False, nullable=False)
    hashed_password = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    passenger_profile = relationship("PassengerProfile", back_populates="user", uselist=False)
    driver_profile = relationship("DriverProfile", back_populates="user", uselist=False)

class PassengerProfile(Base):
    __tablename__ = "passenger_profiles"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    emergency_contact_name = Column(String(100), nullable=True)
    emergency_contact_phone = Column(String(20), nullable=True)
    rating_avg = Column(Float, default=5.0, nullable=False)
    rides_completed = Column(Integer, default=0, nullable=False)
    saved_home_address = Column(String(255), nullable=True)
    saved_work_address = Column(String(255), nullable=True)

    user = relationship("User", back_populates="passenger_profile")

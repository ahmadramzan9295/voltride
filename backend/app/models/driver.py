import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Float, Integer, Text
from sqlalchemy.orm import relationship
from backend.app.core.database import Base

class DriverProfile(Base):
    __tablename__ = "driver_profiles"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    cnic_number = Column(String(20), unique=True, nullable=False) # e.g. 35202-1234567-1
    license_number = Column(String(50), nullable=False)
    license_category = Column(String(20), default="Motorcycle", nullable=False)
    license_expiry = Column(DateTime(timezone=True), nullable=True)
    
    # State machine: draft -> submitted -> under_review -> approved / rejected -> suspended
    verification_status = Column(String(20), default="draft", nullable=False, index=True)
    rejection_reason = Column(Text, nullable=True)
    
    is_online = Column(Boolean, default=False, nullable=False, index=True)
    current_lat = Column(Float, nullable=True)
    current_lng = Column(Float, nullable=True)
    last_location_time = Column(DateTime(timezone=True), nullable=True)
    
    rating_avg = Column(Float, default=5.0, nullable=False)
    rides_completed = Column(Integer, default=0, nullable=False)
    wallet_balance_pkr = Column(Float, default=0.0, nullable=False)
    
    city = Column(String(50), default="Lahore", nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="driver_profile")
    vehicles = relationship("ElectricVehicle", back_populates="driver", cascade="all, delete-orphan")
    documents = relationship("DriverDocument", back_populates="driver", cascade="all, delete-orphan")

class DriverDocument(Base):
    __tablename__ = "driver_documents"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    driver_id = Column(String(36), ForeignKey("driver_profiles.id", ondelete="CASCADE"), nullable=False)
    document_type = Column(String(50), nullable=False) # cnic_front, cnic_back, license_front, selfie
    file_url = Column(String(255), nullable=False)
    verification_status = Column(String(20), default="submitted", nullable=False) # submitted, verified, rejected
    rejection_reason = Column(Text, nullable=True)
    uploaded_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    driver = relationship("DriverProfile", back_populates="documents")

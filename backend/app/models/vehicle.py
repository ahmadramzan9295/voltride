import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Float, Integer, Text
from sqlalchemy.orm import relationship
from backend.app.core.database import Base

ALLOWED_EV_CATEGORIES = ["electric_motorcycle", "electric_scooter", "electric_rickshaw", "electric_car"]

class ElectricVehicle(Base):
    __tablename__ = "electric_vehicles"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    driver_id = Column(String(36), ForeignKey("driver_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    
    # EV Details
    make = Column(String(50), nullable=False) # e.g. Yadea, Metro EV, Road Prince, MS Jaguar, Vlektra, Evee
    model = Column(String(50), nullable=False) # e.g. T9, Ruibin, E8S Pro, 70cc EV, 100cc EV
    year = Column(Integer, nullable=False)
    plate_number = Column(String(20), unique=True, nullable=False, index=True) # e.g. LE-24-1234
    
    # Strict EV Category Enforcement
    category = Column(String(30), default="electric_motorcycle", nullable=False)
    is_electric = Column(Boolean, default=True, nullable=False) # STRICT: Petrol prohibited
    battery_type = Column(String(50), default="Lithium-ion", nullable=False) # Lithium-ion, Graphene, LFP
    battery_capacity_kwh = Column(Float, nullable=False) # e.g. 2.4 kWh
    claimed_range_km = Column(Float, nullable=False) # e.g. 80.0 km
    verified_range_km = Column(Float, nullable=True) # Checked by admin inspection
    
    # Vehicle Verification State Machine:
    # draft -> submitted -> under_review -> approved / rejected -> suspended / expired
    verification_status = Column(String(20), default="draft", nullable=False, index=True)
    rejection_reason = Column(Text, nullable=True)
    inspection_notes = Column(Text, nullable=True)
    approved_at = Column(DateTime(timezone=True), nullable=True)
    
    # Active assignment
    is_active_for_trips = Column(Boolean, default=False, nullable=False)
    
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    driver = relationship("DriverProfile", back_populates="vehicles")
    documents = relationship("VehicleDocument", back_populates="vehicle", cascade="all, delete-orphan")

class VehicleDocument(Base):
    __tablename__ = "vehicle_documents"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    vehicle_id = Column(String(36), ForeignKey("electric_vehicles.id", ondelete="CASCADE"), nullable=False)
    document_type = Column(String(50), nullable=False) # registration_book, roadworthiness_certificate, photo_front, photo_battery, photo_side
    file_url = Column(String(255), nullable=False)
    verification_status = Column(String(20), default="submitted", nullable=False)
    uploaded_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    vehicle = relationship("ElectricVehicle", back_populates="documents")

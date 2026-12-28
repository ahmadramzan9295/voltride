from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class ElectricVehicleCreate(BaseModel):
    make: str = Field(..., example="Yadea")
    model: str = Field(..., example="T9")
    year: int = Field(..., example=2024)
    plate_number: str = Field(..., example="LE-24-9876")
    category: str = Field("electric_motorcycle", example="electric_motorcycle")
    battery_type: str = Field("Lithium-ion", example="Lithium-ion")
    battery_capacity_kwh: float = Field(..., example=2.4)
    claimed_range_km: float = Field(..., example=85.0)

class ElectricVehicleResponse(BaseModel):
    id: str
    driver_id: str
    make: str
    model: str
    year: int
    plate_number: str
    category: str
    is_electric: bool
    battery_type: str
    battery_capacity_kwh: float
    claimed_range_km: float
    verified_range_km: Optional[float] = None
    verification_status: str
    rejection_reason: Optional[str] = None
    inspection_notes: Optional[str] = None
    is_active_for_trips: bool
    created_at: datetime

    class Config:
        from_attributes = True

class DriverApplicationRequest(BaseModel):
    cnic_number: str = Field(..., example="35202-1234567-1")
    license_number: str = Field(..., example="LHE-MOT-2023-999")
    license_category: str = Field("Motorcycle", example="Motorcycle")
    city: str = Field("Lahore", example="Lahore")
    vehicle: ElectricVehicleCreate

class DriverAvailabilityRequest(BaseModel):
    is_online: bool
    lat: Optional[float] = None
    lng: Optional[float] = None

class DriverProfileResponse(BaseModel):
    id: str
    user_id: str
    full_name: str
    phone_number: str
    cnic_masked: str
    license_number: str
    verification_status: str
    rejection_reason: Optional[str] = None
    is_online: bool
    rating_avg: float
    rides_completed: int
    wallet_balance_pkr: float
    city: str
    active_vehicle: Optional[ElectricVehicleResponse] = None

    class Config:
        from_attributes = True

from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class CreateRideRequest(BaseModel):
    pickup_address: str = Field(..., example="Main Market, Gulberg II, Lahore")
    pickup_lat: float = Field(..., example=31.5204)
    pickup_lng: float = Field(..., example=74.3587)
    dropoff_address: str = Field(..., example="Emporium Mall, Johar Town, Lahore")
    dropoff_lat: float = Field(..., example=31.4697)
    dropoff_lng: float = Field(..., example=74.2728)
    offered_fare_pkr: float = Field(..., example=250.0)
    payment_method: str = Field("cash", example="cash") # cash, jazzcash, easypaisa
    city: Optional[str] = Field("Lahore", example="Lahore")
    notes: Optional[str] = None

class RideOfferCreate(BaseModel):
    offered_fare_pkr: float = Field(..., example=260.0)
    eta_minutes: float = Field(..., example=4.0)

class RideOfferResponse(BaseModel):
    id: str
    ride_request_id: str
    driver_id: str
    driver_name: str
    driver_rating: float
    driver_trips_count: int
    vehicle_make: str
    vehicle_model: str
    vehicle_plate_masked: str
    offered_fare_pkr: float
    eta_minutes: float
    distance_to_pickup_km: float
    status: str
    created_at: datetime
    expires_at: datetime

    class Config:
        from_attributes = True

class AcceptOfferRequest(BaseModel):
    offer_id: str
    payment_method: Optional[str] = "cash" # cash, jazzcash, easypaisa

class CounterOfferRequest(BaseModel):
    counter_fare_pkr: float

class VerifyPickupRequest(BaseModel):
    pickup_pin: str = Field(..., min_length=4, max_length=4, example="4821")

class LiveLocationUpdate(BaseModel):
    actor: str = Field(..., example="driver") # driver or passenger
    latitude: float = Field(..., example=31.5204)
    longitude: float = Field(..., example=74.3587)
    speed_kmh: Optional[float] = Field(0.0, example=25.0)
    bearing: Optional[float] = Field(0.0, example=180.0)

class LiveTrackingResponse(BaseModel):
    ride_id: str
    status: str
    driver_lat: Optional[float] = None
    driver_lng: Optional[float] = None
    driver_speed_kmh: Optional[float] = None
    driver_bearing: Optional[float] = None
    passenger_lat: Optional[float] = None
    passenger_lng: Optional[float] = None
    pickup_lat: float
    pickup_lng: float
    dropoff_lat: float
    dropoff_lng: float
    distance_remaining_km: float
    eta_remaining_minutes: float
    payment_method: str
    agreed_fare_pkr: float
    last_updated: Optional[datetime] = None

class CancelRideRequest(BaseModel):
    reason: str

class RateRideRequest(BaseModel):
    rating: int = Field(..., ge=1, le=5)
    feedback: Optional[str] = None

class RideResponse(BaseModel):
    id: str
    request_id: str
    passenger_id: str
    passenger_name: str
    driver_id: Optional[str] = None
    driver_name: Optional[str] = None
    vehicle_id: Optional[str] = None
    vehicle_info: Optional[str] = None
    pickup_address: str
    pickup_lat: float
    pickup_lng: float
    dropoff_address: str
    dropoff_lat: float
    dropoff_lng: float
    final_agreed_fare_pkr: float
    platform_commission_pkr: float
    driver_net_earnings_pkr: float
    status: str
    pickup_pin: Optional[str] = None
    payment_method: str
    payment_status: str
    confirmed_at: datetime
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True

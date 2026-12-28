from pydantic import BaseModel, Field

class FareEstimateRequest(BaseModel):
    pickup_lat: float = Field(..., example=31.5204)
    pickup_lng: float = Field(..., example=74.3587)
    dropoff_lat: float = Field(..., example=31.4826)
    dropoff_lng: float = Field(..., example=74.3033)
    city: str = Field("Lahore", example="Lahore")

class FareEstimateResponse(BaseModel):
    city: str
    currency: str = "PKR"
    distance_km: float
    duration_minutes: float
    base_fare_pkr: float
    distance_fare_pkr: float
    time_fare_pkr: float
    recommended_fare_pkr: float
    min_permitted_offer_pkr: float
    max_permitted_offer_pkr: float
    minimum_fare_pkr: float
    platform_commission_percent: float
    estimated_driver_net_pkr: float

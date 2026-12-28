from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class AdminVerificationAction(BaseModel):
    action: str = Field(..., example="approve") # approve or reject
    reason: str = Field(..., example="Verified valid Punjab Driving License and EV registration card")
    inspection_notes: Optional[str] = None
    verified_range_km: Optional[float] = None

class PricingRuleUpdate(BaseModel):
    base_fare_pkr: float
    per_km_rate_pkr: float
    per_min_rate_pkr: float
    min_fare_pkr: float
    commission_percent: float

class AdminDashboardMetrics(BaseModel):
    total_passengers: int
    total_drivers: int
    pending_driver_applications: int
    approved_ev_drivers: int
    online_drivers: int
    active_trips: int
    completed_trips_today: int
    gross_booking_value_today_pkr: float
    platform_revenue_today_pkr: float
    open_safety_incidents: int

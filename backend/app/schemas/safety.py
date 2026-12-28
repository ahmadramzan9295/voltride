from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class CreateIncidentRequest(BaseModel):
    ride_id: Optional[str] = None
    incident_type: str = Field(..., example="sos_emergency") # sos_emergency, route_deviation, harassment, accident
    severity: str = Field("critical_emergency", example="critical_emergency")
    description: str = Field(..., example="Driver deviated significantly from route without consent")
    incident_lat: Optional[float] = None
    incident_lng: Optional[float] = None

class IncidentResponse(BaseModel):
    id: str
    ride_id: Optional[str] = None
    reported_by_user_id: str
    incident_type: str
    severity: str
    status: str
    description: str
    created_at: datetime
    resolution_notes: Optional[str] = None

    class Config:
        from_attributes = True

class SupportTicketCreate(BaseModel):
    category: str = Field(..., example="fare_dispute")
    subject: str = Field(..., example="Driver requested extra cash above app fare")
    message: str = Field(..., example="Detailed description of issue")

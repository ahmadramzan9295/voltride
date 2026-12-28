from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from backend.app.core.database import get_db
from backend.app.models.safety import SafetyIncident
from backend.app.schemas.safety import CreateIncidentRequest, IncidentResponse
from backend.app.services.websocket_manager import ws_manager

router = APIRouter(prefix="/safety", tags=["Safety & SOS"])

@router.post("/sos", response_model=IncidentResponse)
async def trigger_emergency_sos(
    user_id: str,
    payload: CreateIncidentRequest,
    db: AsyncSession = Depends(get_db)
):
    incident = SafetyIncident(
        ride_id=payload.ride_id,
        reported_by_user_id=user_id,
        incident_type=payload.incident_type or "sos_emergency",
        severity=payload.severity or "critical_emergency",
        description=payload.description or "Passenger activated Emergency SOS",
        incident_lat=payload.incident_lat,
        incident_lng=payload.incident_lng,
        status="open"
    )
    db.add(incident)
    await db.commit()
    await db.refresh(incident)

    # Immediately broadcast critical alert to all connected staff / operations
    await ws_manager.broadcast_to_drivers(
        driver_ids=["admin-broadcast"],
        event_type="CRITICAL_SOS_ALERT",
        data={
            "incident_id": incident.id,
            "ride_id": incident.ride_id,
            "reported_by": user_id,
            "lat": incident.incident_lat,
            "lng": incident.incident_lng,
            "description": incident.description
        }
    )

    return incident

from fastapi import APIRouter, HTTPException
from backend.app.schemas.fare import FareEstimateRequest, FareEstimateResponse
from backend.app.services.fare_service import FareService

router = APIRouter(prefix="/fare", tags=["Fare Calculation"])

@router.post("/estimate", response_model=FareEstimateResponse)
async def estimate_fare(payload: FareEstimateRequest):
    fare_data = FareService.calculate_fare(
        pickup_lat=payload.pickup_lat,
        pickup_lng=payload.pickup_lng,
        dropoff_lat=payload.dropoff_lat,
        dropoff_lng=payload.dropoff_lng,
        city=payload.city
    )
    return FareEstimateResponse(**fare_data)

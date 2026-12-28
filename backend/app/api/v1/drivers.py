import random
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from backend.app.core.database import get_db
from backend.app.models.driver import DriverProfile
from backend.app.models.vehicle import ElectricVehicle, ALLOWED_EV_CATEGORIES
from backend.app.models.ride import RideRequest, Ride
from backend.app.models.ledger import FinancialLedgerEntry
from backend.app.schemas.driver import (
    DriverApplicationRequest, 
    DriverAvailabilityRequest, 
    DriverProfileResponse,
    ElectricVehicleResponse
)
from backend.app.core.redis import update_driver_location

router = APIRouter(prefix="/drivers", tags=["Drivers"])

@router.post("/application")
async def submit_driver_application(
    user_id: str,
    payload: DriverApplicationRequest,
    db: AsyncSession = Depends(get_db)
):
    # 1. STRICT VEHICLE CATEGORY CHECK: Petrol bikes prohibited
    v_data = payload.vehicle
    if v_data.category not in ALLOWED_EV_CATEGORIES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Vehicle category '{v_data.category}' is strictly not permitted. Only verified electric motorcycles/scooters are allowed."
        )

    # 2. Get or create driver profile
    result = await db.execute(select(DriverProfile).where(DriverProfile.user_id == user_id))
    driver = result.scalar_one_or_none()
    if not driver:
        driver = DriverProfile(
            user_id=user_id,
            cnic_number=payload.cnic_number,
            license_number=payload.license_number,
            license_category=payload.license_category,
            city=payload.city,
            verification_status="submitted"
        )
        db.add(driver)
        await db.flush()
    else:
        driver.cnic_number = payload.cnic_number
        driver.license_number = payload.license_number
        driver.verification_status = "submitted"

    # 3. Create electric vehicle record
    vehicle = ElectricVehicle(
        driver_id=driver.id,
        make=v_data.make,
        model=v_data.model,
        year=v_data.year,
        plate_number=v_data.plate_number,
        category=v_data.category,
        is_electric=True, # MANDATORY STRICT EV
        battery_type=v_data.battery_type,
        battery_capacity_kwh=v_data.battery_capacity_kwh,
        claimed_range_km=v_data.claimed_range_km,
        verification_status="submitted"
    )
    db.add(vehicle)
    await db.commit()

    return {
        "success": True,
        "message": "Driver application and electric-bike registration submitted for review.",
        "driver_id": driver.id,
        "vehicle_id": vehicle.id,
        "verification_status": "submitted"
    }

@router.post("/{driver_id}/availability")
async def set_availability(
    driver_id: str,
    payload: DriverAvailabilityRequest,
    db: AsyncSession = Depends(get_db)
):
    driver = await db.get(DriverProfile, driver_id)
    if not driver:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Driver not found")

    # Driver CANNOT go online if not approved
    if payload.is_online and driver.verification_status != "approved":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Driver account is not approved yet. Only approved electric-bike drivers can go online."
        )

    driver.is_online = payload.is_online
    if payload.lat is not None and payload.lng is not None:
        driver.current_lat = payload.lat
        driver.current_lng = payload.lng
        await update_driver_location(driver.id, payload.lat, payload.lng, {
            "driver_id": driver.id,
            "rating": driver.rating_avg,
            "rides": driver.rides_completed
        })

    await db.commit()
    return {"success": True, "is_online": driver.is_online}

@router.get("/{driver_id}/earnings")
async def get_driver_earnings(driver_id: str, db: AsyncSession = Depends(get_db)):
    driver = await db.get(DriverProfile, driver_id)
    if not driver:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Driver not found")

    ledger_result = await db.execute(
        select(FinancialLedgerEntry)
        .where(FinancialLedgerEntry.driver_id == driver_id)
        .order_by(FinancialLedgerEntry.created_at.desc())
        .limit(50)
    )
    entries = ledger_result.scalars().all()

    total_gross = sum(e.amount_pkr for e in entries if e.account_type == "driver_earnings")
    total_commission = sum(e.amount_pkr for e in entries if e.account_type == "platform_commission")

    return {
        "driver_id": driver_id,
        "wallet_balance_pkr": driver.wallet_balance_pkr,
        "total_rides_completed": driver.rides_completed,
        "total_gross_earnings_pkr": total_gross,
        "total_commission_deducted_pkr": total_commission,
        "recent_ledger_transactions": [
            {
                "id": e.id,
                "ride_id": e.ride_id,
                "type": e.entry_type,
                "amount_pkr": e.amount_pkr,
                "account": e.account_type,
                "description": e.description,
                "created_at": e.created_at
            }
            for e in entries
        ]
    }

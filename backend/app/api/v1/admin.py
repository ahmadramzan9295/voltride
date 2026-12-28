import csv
import io
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status, Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, func
from backend.app.core.database import get_db
from backend.app.models.user import User, PassengerProfile
from backend.app.models.driver import DriverProfile
from backend.app.models.vehicle import ElectricVehicle
from backend.app.models.ride import Ride
from backend.app.models.safety import SafetyIncident, AuditLog
from backend.app.models.ledger import FinancialLedgerEntry
from backend.app.schemas.admin import AdminVerificationAction, AdminDashboardMetrics

router = APIRouter(prefix="/admin", tags=["Admin Operations"])

@router.get("/metrics", response_model=AdminDashboardMetrics)
async def get_dashboard_metrics(db: AsyncSession = Depends(get_db)):
    # Total passengers
    passengers_count = (await db.execute(select(func.count(PassengerProfile.id)))).scalar_one() or 0
    # Total drivers
    drivers_count = (await db.execute(select(func.count(DriverProfile.id)))).scalar_one() or 0
    # Pending drivers
    pending_drivers = (await db.execute(
        select(func.count(DriverProfile.id)).where(DriverProfile.verification_status == "submitted")
    )).scalar_one() or 0
    # Approved EV drivers
    approved_drivers = (await db.execute(
        select(func.count(DriverProfile.id)).where(DriverProfile.verification_status == "approved")
    )).scalar_one() or 0
    # Online drivers
    online_drivers = (await db.execute(
        select(func.count(DriverProfile.id)).where(and_(DriverProfile.is_online == True, DriverProfile.verification_status == "approved"))
    )).scalar_one() or 0
    # Active trips
    active_trips = (await db.execute(
        select(func.count(Ride.id)).where(
            Ride.status.in_(["driver_confirmed", "driver_arriving", "driver_arrived", "passenger_verified", "in_progress"])
        )
    )).scalar_one() or 0
    # Completed trips
    completed_trips = (await db.execute(
        select(func.count(Ride.id)).where(Ride.status == "completed")
    )).scalar_one() or 0
    # Gross booking value
    gross_val = (await db.execute(
        select(func.coalesce(func.sum(Ride.final_agreed_fare_pkr), 0.0)).where(Ride.status == "completed")
    )).scalar_one() or 0.0
    # Platform revenue (commission)
    commission_val = (await db.execute(
        select(func.coalesce(func.sum(Ride.platform_commission_pkr), 0.0)).where(Ride.status == "completed")
    )).scalar_one() or 0.0
    # Open safety incidents
    open_incidents = (await db.execute(
        select(func.count(SafetyIncident.id)).where(SafetyIncident.status == "open")
    )).scalar_one() or 0

    return AdminDashboardMetrics(
        total_passengers=passengers_count,
        total_drivers=drivers_count,
        pending_driver_applications=pending_drivers,
        approved_ev_drivers=approved_drivers,
        online_drivers=online_drivers,
        active_trips=active_trips,
        completed_trips_today=completed_trips,
        gross_booking_value_today_pkr=float(gross_val),
        platform_revenue_today_pkr=float(commission_val),
        open_safety_incidents=open_incidents
    )

@router.get("/drivers/pending")
async def get_pending_driver_applications(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(DriverProfile, User, ElectricVehicle)
        .join(User, DriverProfile.user_id == User.id)
        .outerjoin(ElectricVehicle, DriverProfile.id == ElectricVehicle.driver_id)
        .where(DriverProfile.verification_status.in_(["submitted", "under_review"]))
    )
    applications = []
    for driver, user, vehicle in result.all():
        applications.append({
            "driver_id": driver.id,
            "full_name": user.full_name,
            "phone_number": user.phone_number,
            "cnic_number": driver.cnic_number,
            "license_number": driver.license_number,
            "city": driver.city,
            "verification_status": driver.verification_status,
            "vehicle": {
                "id": vehicle.id if vehicle else None,
                "make": vehicle.make if vehicle else None,
                "model": vehicle.model if vehicle else None,
                "year": vehicle.year if vehicle else None,
                "plate_number": vehicle.plate_number if vehicle else None,
                "battery_capacity_kwh": vehicle.battery_capacity_kwh if vehicle else None,
                "claimed_range_km": vehicle.claimed_range_km if vehicle else None,
                "is_electric": vehicle.is_electric if vehicle else False,
                "category": vehicle.category if vehicle else None
            } if vehicle else None
        })
    return applications

@router.post("/drivers/{driver_id}/action")
async def review_driver_application(
    driver_id: str,
    payload: AdminVerificationAction,
    admin_id: str = "admin-1",
    db: AsyncSession = Depends(get_db)
):
    driver = await db.get(DriverProfile, driver_id)
    if not driver:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Driver not found")

    new_status = "approved" if payload.action == "approve" else "rejected"
    driver.verification_status = new_status
    if payload.action == "reject":
        driver.rejection_reason = payload.reason

    # Find associated EV
    ev_res = await db.execute(select(ElectricVehicle).where(ElectricVehicle.driver_id == driver_id))
    vehicle = ev_res.scalar_one_or_none()
    if vehicle:
        # STRICT RULE: Cannot approve if not electric
        if not vehicle.is_electric:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Non-electric vehicle cannot be approved. Platform strictly requires electric motorcycles."
            )
        vehicle.verification_status = new_status
        vehicle.is_active_for_trips = (new_status == "approved")
        if payload.verified_range_km:
            vehicle.verified_range_km = payload.verified_range_km
        if payload.inspection_notes:
            vehicle.inspection_notes = payload.inspection_notes
        if new_status == "approved":
            vehicle.approved_at = datetime.now(timezone.utc)

    # Immutable Audit Log
    audit = AuditLog(
        admin_user_id=admin_id,
        action=f"{payload.action}_driver_and_ev",
        target_entity="DriverProfile",
        target_id=driver_id,
        reason=payload.reason,
        changes_json={
            "status": new_status,
            "vehicle_id": vehicle.id if vehicle else None
        }
    )
    db.add(audit)
    await db.commit()

    return {
        "success": True,
        "driver_id": driver.id,
        "status": driver.verification_status,
        "reason": payload.reason
    }

@router.get("/reports/export-csv")
async def export_financial_report(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Ride).order_by(Ride.confirmed_at.desc()))
    rides = result.scalars().all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Ride ID", "Confirmed At", "Status", "Payment Method", 
        "Agreed Fare (PKR)", "Commission (PKR)", "Driver Net (PKR)"
    ])
    for r in rides:
        writer.writerow([
            r.id, r.confirmed_at.isoformat(), r.status, r.payment_method,
            r.final_agreed_fare_pkr, r.platform_commission_pkr, r.driver_net_earnings_pkr
        ])

    csv_data = output.getvalue()
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=voltride_rides_report.csv"}
    )

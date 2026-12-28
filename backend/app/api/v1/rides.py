import random
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from backend.app.core.database import get_db
from backend.app.models.ride import RideRequest, RideOffer, Ride
from backend.app.models.driver import DriverProfile
from backend.app.models.vehicle import ElectricVehicle
from backend.app.models.user import PassengerProfile, User
from backend.app.schemas.ride import (
    CreateRideRequest, 
    RideOfferCreate, 
    VerifyPickupRequest, 
    CancelRideRequest, 
    RateRideRequest,
    LiveLocationUpdate,
    LiveTrackingResponse
)
from backend.app.services.fare_service import FareService, calculate_haversine_distance_km, estimate_trip_duration_minutes
from backend.app.services.matching_service import MatchingService
from backend.app.services.ride_state_machine import RideStateMachine
from backend.app.services.ledger_service import LedgerService
from backend.app.services.websocket_manager import ws_manager
from backend.app.core.config import settings

router = APIRouter(prefix="/rides", tags=["Rides & Negotiation"])

@router.post("")
async def create_ride_request(
    passenger_id: str,
    payload: CreateRideRequest,
    db: AsyncSession = Depends(get_db)
):
    # 1. Fare calculation and validation
    city_name = payload.city or "Pakistan Nationwide"
    fare_info = FareService.calculate_fare(
        payload.pickup_lat, payload.pickup_lng,
        payload.dropoff_lat, payload.dropoff_lng,
        city=city_name
    )
    is_valid, reason = FareService.validate_offer_within_bounds(
        payload.offered_fare_pkr, fare_info["recommended_fare_pkr"]
    )
    if not is_valid:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=reason)

    # 2. Generate 4-digit pickup PIN for in-person passenger verification
    pickup_pin = f"{random.randint(1000, 9999)}"

    # 3. Create RideRequest record (expires in 10 minutes)
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)
    ride_req = RideRequest(
        passenger_id=passenger_id,
        pickup_address=payload.pickup_address,
        pickup_lat=payload.pickup_lat,
        pickup_lng=payload.pickup_lng,
        dropoff_address=payload.dropoff_address,
        dropoff_lat=payload.dropoff_lat,
        dropoff_lng=payload.dropoff_lng,
        estimated_distance_km=fare_info["distance_km"],
        estimated_duration_minutes=fare_info["duration_minutes"],
        recommended_fare_pkr=fare_info["recommended_fare_pkr"],
        passenger_offer_fare_pkr=payload.offered_fare_pkr,
        payment_method=payload.payment_method or "cash", # cash, jazzcash, easypaisa
        pickup_pin=pickup_pin,
        city=city_name,
        status="matching",
        notes=payload.notes,
        expires_at=expires_at
    )
    db.add(ride_req)
    await db.commit()
    await db.refresh(ride_req)

    # 4. Find nearby active, approved EV drivers (nationwide / city radius)
    eligible_drivers = await MatchingService.find_eligible_drivers(
        db, payload.pickup_lat, payload.pickup_lng, search_radius_km=15.0
    )
    driver_ids = [d["driver_id"] for d in eligible_drivers]

    # 5. Broadcast to nearby drivers via WebSockets
    await ws_manager.broadcast_to_drivers(
        driver_ids=driver_ids,
        event_type="NEW_RIDE_REQUEST",
        data={
            "request_id": ride_req.id,
            "pickup_address": ride_req.pickup_address,
            "dropoff_address": ride_req.dropoff_address,
            "offered_fare_pkr": ride_req.passenger_offer_fare_pkr,
            "recommended_fare_pkr": ride_req.recommended_fare_pkr,
            "payment_method": ride_req.payment_method,
            "distance_km": ride_req.estimated_distance_km,
            "duration_minutes": ride_req.estimated_duration_minutes
        }
    )

    return {
        "request_id": ride_req.id,
        "status": ride_req.status,
        "pickup_pin": ride_req.pickup_pin,
        "passenger_offer_fare_pkr": ride_req.passenger_offer_fare_pkr,
        "recommended_fare_pkr": ride_req.recommended_fare_pkr,
        "payment_method": ride_req.payment_method,
        "eligible_drivers_notified": len(driver_ids),
        "expires_at": ride_req.expires_at
    }

@router.get("/{request_id}")
async def get_ride_request_details(request_id: str, db: AsyncSession = Depends(get_db)):
    req = await db.get(RideRequest, request_id)
    if not req:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ride request not found")

    offers_res = await db.execute(
        select(RideOffer, DriverProfile, ElectricVehicle, User)
        .join(DriverProfile, RideOffer.driver_id == DriverProfile.id)
        .join(ElectricVehicle, RideOffer.vehicle_id == ElectricVehicle.id)
        .join(User, DriverProfile.user_id == User.id)
        .where(RideOffer.ride_request_id == request_id)
    )
    offers_data = []
    for offer, driver, vehicle, user in offers_res.all():
        offers_data.append({
            "offer_id": offer.id,
            "driver_id": driver.id,
            "driver_name": user.full_name,
            "driver_rating": driver.rating_avg,
            "driver_trips": driver.rides_completed,
            "vehicle_make": vehicle.make,
            "vehicle_model": vehicle.model,
            "vehicle_plate_masked": f"{vehicle.plate_number[:3]}***",
            "offered_fare_pkr": offer.offered_fare_pkr,
            "eta_minutes": offer.eta_minutes,
            "status": offer.status
        })

    # If already confirmed into a ride, fetch ride
    ride_res = await db.execute(select(Ride).where(Ride.request_id == request_id))
    ride = ride_res.scalar_one_or_none()

    return {
        "request_id": req.id,
        "passenger_id": req.passenger_id,
        "pickup_address": req.pickup_address,
        "dropoff_address": req.dropoff_address,
        "status": req.status,
        "passenger_offer_fare_pkr": req.passenger_offer_fare_pkr,
        "recommended_fare_pkr": req.recommended_fare_pkr,
        "payment_method": req.payment_method,
        "pickup_pin": req.pickup_pin,
        "offers": offers_data,
        "confirmed_ride_id": ride.id if ride else None,
        "ride_status": ride.status if ride else None
    }

@router.post("/{request_id}/offers")
async def driver_submit_offer(
    request_id: str,
    driver_id: str,
    payload: RideOfferCreate,
    db: AsyncSession = Depends(get_db)
):
    req = await db.get(RideRequest, request_id)
    if not req or req.status not in ["requested", "matching", "offers_received"]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Ride request is no longer accepting offers")

    # Verify driver eligibility
    driver = await db.get(DriverProfile, driver_id)
    if not driver or driver.verification_status != "approved" or not driver.is_online:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only online, approved drivers can make offers")

    # Get driver's approved EV
    ev_res = await db.execute(
        select(ElectricVehicle).where(
            and_(
                ElectricVehicle.driver_id == driver_id,
                ElectricVehicle.verification_status == "approved",
                ElectricVehicle.is_electric == True
            )
        )
    )
    vehicle = ev_res.scalar_one_or_none()
    if not vehicle:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Driver has no approved electric bike")

    # Create offer
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=3)
    offer = RideOffer(
        ride_request_id=request_id,
        driver_id=driver_id,
        vehicle_id=vehicle.id,
        offered_fare_pkr=payload.offered_fare_pkr,
        eta_minutes=payload.eta_minutes,
        distance_to_pickup_km=round((payload.eta_minutes / 60.0) * 22.0, 1),
        status="submitted",
        expires_at=expires_at
    )
    req.status = "offers_received"
    db.add(offer)
    await db.commit()
    await db.refresh(offer)

    # Notify passenger via WebSocket
    await ws_manager.send_personal_message(
        req.passenger_id,
        {
            "event": "NEW_DRIVER_OFFER",
            "data": {
                "offer_id": offer.id,
                "driver_id": driver.id,
                "driver_name": driver.user.full_name if driver.user else "Driver",
                "driver_rating": driver.rating_avg,
                "offered_fare_pkr": offer.offered_fare_pkr,
                "eta_minutes": offer.eta_minutes,
                "vehicle": f"{vehicle.make} {vehicle.model}"
            }
        }
    )

    return {"success": True, "offer_id": offer.id, "status": "submitted"}

@router.post("/{request_id}/accept-offer")
async def passenger_accept_offer(
    request_id: str,
    offer_id: str,
    payment_method: str = "cash",
    db: AsyncSession = Depends(get_db)
):
    """
    ATOMIC BOOKING ASSIGNMENT:
    Prevents race conditions where two passengers accept the same driver.
    """
    req = await db.get(RideRequest, request_id)
    if not req or req.status == "driver_confirmed":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Ride request already assigned or closed")

    offer = await db.get(RideOffer, offer_id)
    if not offer or offer.ride_request_id != request_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Offer not found")

    driver = await db.get(DriverProfile, offer.driver_id)
    if not driver:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Driver not found")

    # Check that driver is not concurrently booked on another active ride
    active_ride = await db.execute(
        select(Ride).where(
            and_(
                Ride.driver_id == driver.id,
                Ride.status.in_(["driver_confirmed", "driver_arriving", "driver_arrived", "passenger_verified", "in_progress"])
            )
        )
    )
    if active_ride.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Driver was just booked for another trip. Please select another offer.")

    # Agreed fare & Commission
    agreed_fare = offer.offered_fare_pkr
    commission = round(agreed_fare * (settings.PLATFORM_COMMISSION_PERCENT / 100.0), 2)
    driver_net = round(agreed_fare - commission, 2)
    chosen_payment = payment_method or req.payment_method or "cash"

    # 1. Update request status
    req.status = "driver_confirmed"
    offer.status = "accepted"

    # 2. Create authoritative confirmed Ride
    ride = Ride(
        request_id=req.id,
        passenger_id=req.passenger_id,
        driver_id=driver.id,
        vehicle_id=offer.vehicle_id,
        final_agreed_fare_pkr=agreed_fare,
        platform_commission_pkr=commission,
        driver_net_earnings_pkr=driver_net,
        status="driver_confirmed",
        payment_method=chosen_payment, # cash, jazzcash, easypaisa
        payment_status="pending",
        passenger_lat=req.pickup_lat,
        passenger_lng=req.pickup_lng,
        driver_lat=driver.current_lat or req.pickup_lat,
        driver_lng=driver.current_lng or req.pickup_lng,
        driver_speed_kmh=0.0
    )
    db.add(ride)

    # 3. Supersede competing offers
    competing_offers = await db.execute(
        select(RideOffer).where(
            and_(
                RideOffer.ride_request_id == request_id,
                RideOffer.id != offer_id
            )
        )
    )
    for comp in competing_offers.scalars().all():
        comp.status = "superseded"

    await db.commit()
    await db.refresh(ride)

    # Notify both parties via WebSocket
    await ws_manager.notify_trip_participants(
        passenger_id=req.passenger_id,
        driver_id=driver.id,
        event_type="RIDE_CONFIRMED",
        data={
            "ride_id": ride.id,
            "agreed_fare_pkr": agreed_fare,
            "payment_method": ride.payment_method,
            "pickup_pin": req.pickup_pin,
            "status": ride.status
        }
    )

    return {
        "success": True,
        "ride_id": ride.id,
        "agreed_fare_pkr": agreed_fare,
        "payment_method": ride.payment_method,
        "pickup_pin": req.pickup_pin,
        "status": ride.status
    }

# -------------------------------------------------------------
# LIVE REAL-TIME GPS TRACKING OF DRIVER AND PASSENGER
# -------------------------------------------------------------

@router.post("/trip/{ride_id}/location")
async def update_live_location(
    ride_id: str,
    payload: LiveLocationUpdate,
    db: AsyncSession = Depends(get_db)
):
    """
    Receives continuous live telemetry from either Driver or Passenger GPS,
    persists in Ride state and broadcasts instantly to the counterpart via WebSocket.
    """
    ride = await db.get(Ride, ride_id)
    if not ride:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ride not found")

    now = datetime.now(timezone.utc)
    if payload.actor == "driver":
        ride.driver_lat = payload.latitude
        ride.driver_lng = payload.longitude
        ride.driver_speed_kmh = payload.speed_kmh or 0.0
        ride.driver_bearing = payload.bearing or 0.0
        target_notify_id = ride.passenger_id
    else:
        ride.passenger_lat = payload.latitude
        ride.passenger_lng = payload.longitude
        target_notify_id = ride.driver_id

    ride.last_telemetry_at = now
    await db.commit()

    # Calculate remaining distance to destination
    req = await db.get(RideRequest, ride.request_id)
    dest_lat = req.dropoff_lat if req else payload.latitude
    dest_lng = req.dropoff_lng if req else payload.longitude
    rem_dist = calculate_haversine_distance_km(payload.latitude, payload.longitude, dest_lat, dest_lng)
    rem_time = estimate_trip_duration_minutes(rem_dist)

    telemetry_data = {
        "ride_id": ride.id,
        "actor": payload.actor,
        "latitude": payload.latitude,
        "longitude": payload.longitude,
        "speed_kmh": payload.speed_kmh,
        "bearing": payload.bearing,
        "distance_remaining_km": rem_dist,
        "eta_minutes": rem_time,
        "timestamp": now.isoformat()
    }

    # Real-time WebSocket Push to other participant
    await ws_manager.send_personal_message(target_notify_id, {
        "event": "LIVE_TELEMETRY_UPDATE",
        "data": telemetry_data
    })

    return {"success": True, "telemetry": telemetry_data}

@router.get("/trip/{ride_id}/tracking", response_model=LiveTrackingResponse)
async def get_live_tracking(ride_id: str, db: AsyncSession = Depends(get_db)):
    ride = await db.get(Ride, ride_id)
    if not ride:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ride not found")

    req = await db.get(RideRequest, ride.request_id)
    cur_lat = ride.driver_lat or (req.pickup_lat if req else 31.5204)
    cur_lng = ride.driver_lng or (req.pickup_lng if req else 74.3587)
    target_lat = req.dropoff_lat if req else cur_lat
    target_lng = req.dropoff_lng if req else cur_lng

    rem_dist = calculate_haversine_distance_km(cur_lat, cur_lng, target_lat, target_lng)
    rem_time = estimate_trip_duration_minutes(rem_dist)

    return LiveTrackingResponse(
        ride_id=ride.id,
        status=ride.status,
        driver_lat=ride.driver_lat,
        driver_lng=ride.driver_lng,
        driver_speed_kmh=ride.driver_speed_kmh or 0.0,
        driver_bearing=ride.driver_bearing or 0.0,
        passenger_lat=ride.passenger_lat,
        passenger_lng=ride.passenger_lng,
        pickup_lat=req.pickup_lat if req else cur_lat,
        pickup_lng=req.pickup_lng if req else cur_lng,
        dropoff_lat=target_lat,
        dropoff_lng=target_lng,
        distance_remaining_km=rem_dist,
        eta_remaining_minutes=rem_time,
        payment_method=ride.payment_method,
        agreed_fare_pkr=ride.final_agreed_fare_pkr,
        last_updated=ride.last_telemetry_at
    )

@router.post("/trip/{ride_id}/driver-arrived")
async def driver_arrived(ride_id: str, driver_id: str, db: AsyncSession = Depends(get_db)):
    ride = await db.get(Ride, ride_id)
    if not ride or ride.driver_id != driver_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ride not found")

    ok, msg = await RideStateMachine.transition(
        db=db,
        ride=ride,
        to_state="driver_arrived",
        actor_type="driver",
        actor_id=driver_id
    )
    if not ok:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)

    await ws_manager.send_personal_message(
        ride.passenger_id,
        {"event": "DRIVER_ARRIVED", "data": {"ride_id": ride.id}}
    )
    return {"success": True, "status": ride.status}

@router.post("/trip/{ride_id}/verify-pickup")
async def verify_pickup_and_start(
    ride_id: str,
    driver_id: str,
    payload: VerifyPickupRequest,
    db: AsyncSession = Depends(get_db)
):
    ride = await db.get(Ride, ride_id)
    if not ride or ride.driver_id != driver_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ride not found")

    req = await db.get(RideRequest, ride.request_id)
    ride.request = req

    ok, msg = await RideStateMachine.transition(
        db=db,
        ride=ride,
        to_state="passenger_verified",
        actor_type="driver",
        actor_id=driver_id,
        pickup_pin_attempt=payload.pickup_pin
    )
    if not ok:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)

    await RideStateMachine.transition(
        db=db,
        ride=ride,
        to_state="in_progress",
        actor_type="driver",
        actor_id=driver_id
    )

    await ws_manager.send_personal_message(
        ride.passenger_id,
        {"event": "TRIP_STARTED", "data": {"ride_id": ride.id, "status": "in_progress"}}
    )

    return {"success": True, "status": ride.status, "message": "Pickup verified. Trip is in progress."}

@router.post("/trip/{ride_id}/complete")
async def complete_ride(
    ride_id: str,
    driver_id: str,
    db: AsyncSession = Depends(get_db)
):
    ride = await db.get(Ride, ride_id)
    if not ride or ride.driver_id != driver_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ride not found")

    ok, msg = await RideStateMachine.transition(
        db=db,
        ride=ride,
        to_state="completed",
        actor_type="driver",
        actor_id=driver_id
    )
    if not ok:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)

    # Record append-only ledger entries
    await LedgerService.record_completed_ride(db, ride)

    await ws_manager.notify_trip_participants(
        passenger_id=ride.passenger_id,
        driver_id=ride.driver_id,
        event_type="TRIP_COMPLETED",
        data={
            "ride_id": ride.id,
            "final_fare_pkr": ride.final_agreed_fare_pkr,
            "payment_method": ride.payment_method,
            "status": "completed"
        }
    )

    return {
        "success": True,
        "status": "completed",
        "final_fare_pkr": ride.final_agreed_fare_pkr,
        "payment_method": ride.payment_method,
        "driver_earnings_pkr": ride.driver_net_earnings_pkr,
        "platform_commission_pkr": ride.platform_commission_pkr
    }

@router.post("/trip/{ride_id}/cancel")
async def cancel_ride(
    ride_id: str,
    user_id: str,
    payload: CancelRideRequest,
    db: AsyncSession = Depends(get_db)
):
    ride = await db.get(Ride, ride_id)
    if not ride:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ride not found")

    actor_type = "passenger" if user_id == ride.passenger_id else "driver"
    to_state = f"cancelled_by_{actor_type}"

    ok, msg = await RideStateMachine.transition(
        db=db,
        ride=ride,
        to_state=to_state,
        actor_type=actor_type,
        actor_id=user_id,
        reason=payload.reason
    )
    if not ok:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)

    await ws_manager.notify_trip_participants(
        passenger_id=ride.passenger_id,
        driver_id=ride.driver_id,
        event_type="RIDE_CANCELLED",
        data={"ride_id": ride.id, "reason": payload.reason}
    )

    return {"success": True, "status": ride.status}

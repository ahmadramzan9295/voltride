from typing import List, Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, not_
from backend.app.models.driver import DriverProfile
from backend.app.models.vehicle import ElectricVehicle
from backend.app.models.ride import Ride
from backend.app.services.fare_service import calculate_haversine_distance_km

ACTIVE_RIDE_STATES = [
    "driver_confirmed", 
    "driver_arriving", 
    "driver_arrived", 
    "passenger_verified", 
    "in_progress"
]

class MatchingService:
    @staticmethod
    async def find_eligible_drivers(
        db: AsyncSession,
        pickup_lat: float,
        pickup_lng: float,
        search_radius_km: float = 7.0
    ) -> List[Dict[str, Any]]:
        """
        Queries approved, online drivers with verified electric bikes,
        strictly excluding drivers with active trips.
        """
        # 1. Fetch all online and approved drivers
        query = (
            select(DriverProfile, ElectricVehicle)
            .join(ElectricVehicle, DriverProfile.id == ElectricVehicle.driver_id)
            .where(
                and_(
                    DriverProfile.is_online == True,
                    DriverProfile.verification_status == "approved",
                    ElectricVehicle.verification_status == "approved",
                    ElectricVehicle.is_electric == True, # STRICT: Only EV allowed
                    ElectricVehicle.is_active_for_trips == True
                )
            )
        )
        result = await db.execute(query)
        rows = result.all()

        # 2. Get list of driver IDs currently on active rides
        active_rides_query = select(Ride.driver_id).where(
            Ride.status.in_(ACTIVE_RIDE_STATES)
        )
        active_driver_ids_result = await db.execute(active_rides_query)
        busy_driver_ids = set(active_driver_ids_result.scalars().all())

        eligible_drivers = []
        for driver, vehicle in rows:
            if driver.id in busy_driver_ids:
                continue # Skip busy driver

            # Fallback to driver's last reported location or default Lahore center if none yet
            d_lat = driver.current_lat if driver.current_lat is not None else 31.5204
            d_lng = driver.current_lng if driver.current_lng is not None else 74.3587

            dist_km = calculate_haversine_distance_km(pickup_lat, pickup_lng, d_lat, d_lng)
            if dist_km <= search_radius_km:
                eta_minutes = round(max((dist_km / 25.0) * 60.0, 2.0), 1)
                eligible_drivers.append({
                    "driver_id": driver.id,
                    "driver_name": driver.user.full_name if driver.user else "Driver",
                    "driver_rating": driver.rating_avg,
                    "driver_trips_count": driver.rides_completed,
                    "vehicle_id": vehicle.id,
                    "vehicle_make": vehicle.make,
                    "vehicle_model": vehicle.model,
                    "vehicle_plate_masked": f"{vehicle.plate_number[:3]}***" if len(vehicle.plate_number) > 3 else vehicle.plate_number,
                    "battery_capacity_kwh": vehicle.battery_capacity_kwh,
                    "claimed_range_km": vehicle.claimed_range_km,
                    "distance_km": dist_km,
                    "eta_minutes": eta_minutes
                })

        # Sort by closest arrival time
        eligible_drivers.sort(key=lambda x: x["eta_minutes"])
        return eligible_drivers

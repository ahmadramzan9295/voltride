import math
from typing import Dict, Any, Tuple
from backend.app.core.config import settings

def calculate_haversine_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculates great-circle distance between two coordinates in kilometers, adjusted by 1.25 urban road routing factor."""
    R = 6371.0 # Earth radius in km
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2) ** 2 + 
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * 
         math.sin(dlon / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    straight_km = R * c
    # Urban road routing factor across Pakistan cities
    return round(max(straight_km * 1.25, 0.5), 2)

def estimate_trip_duration_minutes(distance_km: float) -> float:
    """Estimates travel time in Pakistani urban electric motorcycle traffic (average 22 km/h in city conditions)."""
    avg_speed_kmh = 22.0
    hours = distance_km / avg_speed_kmh
    minutes = hours * 60.0
    return round(max(minutes, 3.0), 1)

class FareService:
    @staticmethod
    def calculate_fare(
        pickup_lat: float, 
        pickup_lng: float, 
        dropoff_lat: float, 
        dropoff_lng: float,
        city: str = "Pakistan Nationwide"
    ) -> Dict[str, Any]:
        distance_km = calculate_haversine_distance_km(pickup_lat, pickup_lng, dropoff_lat, dropoff_lng)
        duration_mins = estimate_trip_duration_minutes(distance_km)
        
        base_fare = settings.BASE_FARE_PKR # Rs. 50
        per_km_rate = settings.PER_KM_RATE_PKR # Rs. 22
        per_min_rate = settings.PER_MIN_RATE_PKR # Rs. 2.5
        min_fare = settings.MIN_FARE_PKR # Rs. 80
        commission_percent = settings.PLATFORM_COMMISSION_PERCENT # 10%

        distance_fare = round(distance_km * per_km_rate, 2)
        time_fare = round(duration_mins * per_min_rate, 2)
        raw_recommended = base_fare + distance_fare + time_fare
        recommended_fare = round(max(raw_recommended, min_fare), 0)
        
        # Negotiation bounds:
        min_permitted_offer = round(max(recommended_fare * (1.0 - (settings.NEGOTIATION_MIN_DISCOUNT_PERCENT / 100.0)), min_fare), 0)
        max_permitted_offer = round(recommended_fare * (1.0 + (settings.NEGOTIATION_MAX_SURCHARGE_PERCENT / 100.0)), 0)
        
        driver_commission = round(recommended_fare * (commission_percent / 100.0), 2)
        driver_net = round(recommended_fare - driver_commission, 2)

        return {
            "city": city or "Pakistan Nationwide",
            "currency": settings.DEFAULT_CURRENCY,
            "distance_km": distance_km,
            "duration_minutes": duration_mins,
            "base_fare_pkr": base_fare,
            "distance_fare_pkr": distance_fare,
            "time_fare_pkr": time_fare,
            "recommended_fare_pkr": recommended_fare,
            "min_permitted_offer_pkr": min_permitted_offer,
            "max_permitted_offer_pkr": max_permitted_offer,
            "minimum_fare_pkr": min_fare,
            "platform_commission_percent": commission_percent,
            "estimated_driver_net_pkr": driver_net
        }

    @staticmethod
    def validate_offer_within_bounds(offered_fare: float, recommended_fare: float) -> Tuple[bool, str]:
        min_allowed = max(recommended_fare * (1.0 - (settings.NEGOTIATION_MIN_DISCOUNT_PERCENT / 100.0)), settings.MIN_FARE_PKR)
        max_allowed = recommended_fare * (1.0 + (settings.NEGOTIATION_MAX_SURCHARGE_PERCENT / 100.0))

        if offered_fare < min_allowed:
            return False, f"Offered fare Rs. {offered_fare:.0f} is below minimum allowable Rs. {min_allowed:.0f}"
        if offered_fare > max_allowed:
            return False, f"Offered fare Rs. {offered_fare:.0f} exceeds maximum allowable Rs. {max_allowed:.0f}"
        return True, "Valid"

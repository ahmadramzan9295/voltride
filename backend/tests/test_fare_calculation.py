import pytest
from backend.app.services.fare_service import (
    FareService,
    calculate_haversine_distance_km,
    estimate_trip_duration_minutes
)

def test_haversine_distance_lahore():
    # Gulberg (31.5204, 74.3587) to Johar Town (31.4697, 74.2728)
    dist = calculate_haversine_distance_km(31.5204, 74.3587, 31.4697, 74.2728)
    assert 10.0 <= dist <= 16.0 # Urban routing distance between Gulberg and Johar Town

def test_duration_estimation():
    dist = 11.0 # 11 km
    duration = estimate_trip_duration_minutes(dist)
    assert 25.0 <= duration <= 35.0 # ~30 minutes on urban EV bike

def test_fare_calculation_rules():
    # Test short ride (Gulberg to Model Town ~5km)
    fare = FareService.calculate_fare(31.5204, 74.3587, 31.4826, 74.3033, "Lahore")
    
    assert fare["currency"] == "PKR"
    assert fare["city"] == "Lahore"
    assert fare["base_fare_pkr"] == 50.0
    assert fare["recommended_fare_pkr"] >= fare["minimum_fare_pkr"]
    assert fare["min_permitted_offer_pkr"] <= fare["recommended_fare_pkr"]
    assert fare["max_permitted_offer_pkr"] >= fare["recommended_fare_pkr"]
    assert fare["platform_commission_percent"] == 10.0
    assert fare["estimated_driver_net_pkr"] < fare["recommended_fare_pkr"]

def test_negotiation_bounds_validation():
    recommended = 200.0
    # Valid offer within [-25%, +40%]
    is_valid, _ = FareService.validate_offer_within_bounds(180.0, recommended)
    assert is_valid is True

    # Too low offer (< 150)
    is_valid, reason = FareService.validate_offer_within_bounds(120.0, recommended)
    assert is_valid is False
    assert "below minimum allowable" in reason

    # Too high offer (> 280)
    is_valid, reason = FareService.validate_offer_within_bounds(350.0, recommended)
    assert is_valid is False
    assert "exceeds maximum allowable" in reason

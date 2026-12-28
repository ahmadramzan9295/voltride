import pytest
from httpx import AsyncClient
from sqlalchemy import select
from backend.app.models.user import User, PassengerProfile
from backend.app.models.driver import DriverProfile

@pytest.mark.asyncio
async def test_register_with_email_and_phone(client: AsyncClient, test_db):
    # 1. Register with Email
    email_res = await client.post("/api/v1/auth/register", json={
        "full_name": "Email User",
        "email": "pakistan.rider@example.com",
        "role": "passenger",
        "city": "Karachi"
    })
    assert email_res.status_code == 200
    email_data = email_res.json()
    assert email_data["email"] == "pakistan.rider@example.com"
    assert email_data["user_id"] is not None

    # 2. Register with Phone
    phone_res = await client.post("/api/v1/auth/register", json={
        "full_name": "Phone User",
        "phone_number": "03129998877",
        "role": "passenger",
        "city": "Islamabad"
    })
    assert phone_res.status_code == 200
    phone_data = phone_res.json()
    assert phone_data["phone_number"] == "+923129998877"

@pytest.mark.asyncio
async def test_payment_methods_and_live_tracking(client: AsyncClient, test_db):
    # Fetch passenger & driver
    p_user = (await test_db.execute(select(User).where(User.phone_number == "+923009998877"))).scalar_one()
    p_profile = (await test_db.execute(select(PassengerProfile).where(PassengerProfile.user_id == p_user.id))).scalar_one()
    d_user = (await test_db.execute(select(User).where(User.phone_number == "+923001112233"))).scalar_one()
    d_profile = (await test_db.execute(select(DriverProfile).where(DriverProfile.user_id == d_user.id))).scalar_one()

    # 1. Create ride request with JazzCash payment
    create_res = await client.post(f"/api/v1/rides?passenger_id={p_profile.id}", json={
        "pickup_address": "I.I. Chundrigar Road, Karachi",
        "pickup_lat": 24.8532,
        "pickup_lng": 67.0050,
        "dropoff_address": "Clifton Beach, Karachi",
        "dropoff_lat": 24.8138,
        "dropoff_lng": 67.0300,
        "offered_fare_pkr": 280.0,
        "payment_method": "jazzcash",
        "city": "Karachi"
    })
    assert create_res.status_code == 200
    req_id = create_res.json()["request_id"]
    assert create_res.json()["payment_method"] == "jazzcash"

    # 2. Driver submits offer
    offer_res = await client.post(f"/api/v1/rides/{req_id}/offers?driver_id={d_profile.id}", json={
        "offered_fare_pkr": 280.0,
        "eta_minutes": 5.0
    })
    assert offer_res.status_code == 200
    offer_id = offer_res.json()["offer_id"]

    # 3. Passenger accepts with EasyPaisa option
    accept_res = await client.post(f"/api/v1/rides/{req_id}/accept-offer?offer_id={offer_id}&payment_method=easypaisa")
    assert accept_res.status_code == 200
    ride_id = accept_res.json()["ride_id"]
    assert accept_res.json()["payment_method"] == "easypaisa"

    # 4. Live Driver GPS Telemetry update
    driver_loc_res = await client.post(f"/api/v1/rides/trip/{ride_id}/location", json={
        "actor": "driver",
        "latitude": 24.8500,
        "longitude": 67.0100,
        "speed_kmh": 28.5,
        "bearing": 175.0
    })
    assert driver_loc_res.status_code == 200
    assert driver_loc_res.json()["telemetry"]["actor"] == "driver"

    # 5. Live Passenger GPS Telemetry update
    passenger_loc_res = await client.post(f"/api/v1/rides/trip/{ride_id}/location", json={
        "actor": "passenger",
        "latitude": 24.8532,
        "longitude": 67.0050
    })
    assert passenger_loc_res.status_code == 200

    # 6. Retrieve live tracking telemetry of BOTH driver and passenger
    track_res = await client.get(f"/api/v1/rides/trip/{ride_id}/tracking")
    assert track_res.status_code == 200
    track_data = track_res.json()
    assert track_data["driver_lat"] == 24.8500
    assert track_data["passenger_lat"] == 24.8532
    assert track_data["driver_speed_kmh"] == 28.5
    assert track_data["payment_method"] == "easypaisa"
    assert track_data["distance_remaining_km"] > 0

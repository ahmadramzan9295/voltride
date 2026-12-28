import pytest
from httpx import AsyncClient
from sqlalchemy import select
from backend.app.models.user import User, PassengerProfile
from backend.app.models.driver import DriverProfile
from backend.app.models.ride import Ride, RideRequest
from backend.app.models.ledger import FinancialLedgerEntry

@pytest.mark.asyncio
async def test_full_booking_vertical_slice(client: AsyncClient, test_db):
    # 1. Fetch seeded passenger and driver
    p_user = (await test_db.execute(select(User).where(User.phone_number == "+923009998877"))).scalar_one()
    p_profile = (await test_db.execute(select(PassengerProfile).where(PassengerProfile.user_id == p_user.id))).scalar_one()

    d_user = (await test_db.execute(select(User).where(User.phone_number == "+923001112233"))).scalar_one()
    d_profile = (await test_db.execute(select(DriverProfile).where(DriverProfile.user_id == d_user.id))).scalar_one()

    # 2. Fare Estimation
    fare_res = await client.post("/api/v1/fare/estimate", json={
        "pickup_lat": 31.5204,
        "pickup_lng": 74.3587,
        "dropoff_lat": 31.4697,
        "dropoff_lng": 74.2728,
        "city": "Lahore"
    })
    assert fare_res.status_code == 200
    fare_data = fare_res.json()
    rec_fare = fare_data["recommended_fare_pkr"]
    assert rec_fare > 100

    # 3. Passenger creates ride request with offer
    offer_amount = rec_fare # Accept recommended as initial offer
    create_res = await client.post(f"/api/v1/rides?passenger_id={p_profile.id}", json={
        "pickup_address": "Main Market Gulberg, Lahore",
        "pickup_lat": 31.5204,
        "pickup_lng": 74.3587,
        "dropoff_address": "Emporium Mall Johar Town, Lahore",
        "dropoff_lat": 31.4697,
        "dropoff_lng": 74.2728,
        "offered_fare_pkr": offer_amount
    })
    assert create_res.status_code == 200
    req_data = create_res.json()
    req_id = req_data["request_id"]
    pickup_pin = req_data["pickup_pin"]
    assert len(pickup_pin) == 4

    # 4. Approved EV Driver submits an offer
    driver_offer_res = await client.post(f"/api/v1/rides/{req_id}/offers?driver_id={d_profile.id}", json={
        "offered_fare_pkr": offer_amount,
        "eta_minutes": 3.5
    })
    assert driver_offer_res.status_code == 200
    offer_id = driver_offer_res.json()["offer_id"]

    # 5. Passenger accepts driver offer -> Atomic Confirmation
    accept_res = await client.post(f"/api/v1/rides/{req_id}/accept-offer?offer_id={offer_id}")
    assert accept_res.status_code == 200
    ride_data = accept_res.json()
    ride_id = ride_data["ride_id"]
    assert ride_data["status"] == "driver_confirmed"

    # 6. Driver arrives
    arrived_res = await client.post(f"/api/v1/rides/trip/{ride_id}/driver-arrived?driver_id={d_profile.id}")
    assert arrived_res.status_code == 200

    # 7. Driver attempts verification with WRONG PIN -> must fail
    wrong_pin_res = await client.post(f"/api/v1/rides/trip/{ride_id}/verify-pickup?driver_id={d_profile.id}", json={
        "pickup_pin": "0000"
    })
    assert wrong_pin_res.status_code == 400
    assert "Invalid 4-digit pickup PIN" in wrong_pin_res.json()["detail"]

    # 8. Driver enters CORRECT PIN -> verifies and starts trip
    correct_pin_res = await client.post(f"/api/v1/rides/trip/{ride_id}/verify-pickup?driver_id={d_profile.id}", json={
        "pickup_pin": pickup_pin
    })
    assert correct_pin_res.status_code == 200
    assert correct_pin_res.json()["status"] == "in_progress"

    # 9. Complete Trip
    complete_res = await client.post(f"/api/v1/rides/trip/{ride_id}/complete?driver_id={d_profile.id}")
    assert complete_res.status_code == 200
    completed_data = complete_res.json()
    assert completed_data["status"] == "completed"
    assert completed_data["final_fare_pkr"] == offer_amount

    # 10. Verify Append-Only Financial Ledger Entries
    ledger_entries = (await test_db.execute(
        select(FinancialLedgerEntry).where(FinancialLedgerEntry.ride_id == ride_id)
    )).scalars().all()
    assert len(ledger_entries) == 2 # 1 for driver net earnings, 1 for platform commission

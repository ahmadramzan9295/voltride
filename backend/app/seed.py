from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from backend.app.models.user import User, PassengerProfile
from backend.app.models.driver import DriverProfile
from backend.app.models.vehicle import ElectricVehicle
from backend.app.models.pricing import City, ServiceZone, PricingRule

PAKISTAN_CITIES = [
    {"name": "Lahore", "code": "LHE", "lat": 31.5204, "lng": 74.3587, "radius": 35.0},
    {"name": "Karachi", "code": "KHI", "lat": 24.8607, "lng": 67.0011, "radius": 45.0},
    {"name": "Islamabad", "code": "ISB", "lat": 33.6844, "lng": 73.0479, "radius": 30.0},
    {"name": "Rawalpindi", "code": "RWP", "lat": 33.5651, "lng": 73.0169, "radius": 30.0},
    {"name": "Faisalabad", "code": "FSD", "lat": 31.4504, "lng": 73.1350, "radius": 25.0},
    {"name": "Multan", "code": "MUX", "lat": 30.1575, "lng": 71.5249, "radius": 25.0},
    {"name": "Peshawar", "code": "PEW", "lat": 34.0151, "lng": 71.5249, "radius": 25.0},
    {"name": "Quetta", "code": "UET", "lat": 30.1798, "lng": 66.9750, "radius": 25.0},
    {"name": "Gujranwala", "code": "GWA", "lat": 32.1877, "lng": 74.1945, "radius": 20.0},
    {"name": "Sialkot", "code": "SKT", "lat": 32.4945, "lng": 74.5229, "radius": 20.0},
    {"name": "Hyderabad", "code": "HYD", "lat": 25.3960, "lng": 68.3578, "radius": 20.0},
]

async def seed_initial_data(db: AsyncSession):
    # 1. Seed Nationwide Pakistan Cities & Pricing
    for c in PAKISTAN_CITIES:
        city_res = await db.execute(select(City).where(City.code == c["code"]))
        city_rec = city_res.scalar_one_or_none()
        if not city_rec:
            city_rec = City(
                name=c["name"],
                code=c["code"],
                is_active=True,
                center_lat=c["lat"],
                center_lng=c["lng"],
                radius_km=c["radius"]
            )
            db.add(city_rec)
            await db.flush()

            # Seed Default Pricing Rule for City
            db.add(PricingRule(
                city_id=city_rec.id,
                base_fare_pkr=50.0,
                per_km_rate_pkr=22.0,
                per_min_rate_pkr=2.5,
                min_fare_pkr=80.0,
                commission_percent=10.0
            ))

    # 2. Seed Approved EV Driver (Tariq - Yadea T9 Electric Motorcycle)
    driver_user_res = await db.execute(select(User).where(User.phone_number == "+923001112233"))
    if not driver_user_res.scalar_one_or_none():
        driver_user = User(
            phone_number="+923001112233",
            email="tariq.driver@voltride.pk",
            full_name="Tariq Mahmood",
            role="driver",
            is_phone_verified=True,
            is_email_verified=True,
            city="Lahore"
        )
        db.add(driver_user)
        await db.flush()

        driver_profile = DriverProfile(
            user_id=driver_user.id,
            cnic_number="00000-0000000-0",
            license_number="DEMO-LICENSE-001",
            license_category="Motorcycle",
            verification_status="approved",
            is_online=True,
            current_lat=31.5230,
            current_lng=74.3590, # Gulberg Main Market
            rating_avg=4.9,
            rides_completed=142,
            city="Lahore"
        )
        db.add(driver_profile)
        await db.flush()

        # Mandatory Electric Bike
        ev = ElectricVehicle(
            driver_id=driver_profile.id,
            make="Yadea",
            model="T9 Electric",
            year=2024,
            plate_number="LE-24-7711",
            category="electric_motorcycle",
            is_electric=True,
            battery_type="Graphene TTFAR",
            battery_capacity_kwh=2.8,
            claimed_range_km=90.0,
            verified_range_km=85.0,
            verification_status="approved",
            is_active_for_trips=True
        )
        db.add(ev)

    # 3. Seed Passenger (Ahmad - Lahore)
    passenger_user_res = await db.execute(select(User).where(User.phone_number == "+923009998877"))
    if not passenger_user_res.scalar_one_or_none():
        p_user = User(
            phone_number="+923009998877",
            email="ahmad@example.com",
            full_name="Ahmad Ramzan",
            role="passenger",
            is_phone_verified=True,
            is_email_verified=True,
            city="Lahore"
        )
        db.add(p_user)
        await db.flush()

        p_prof = PassengerProfile(
            user_id=p_user.id,
            emergency_contact_name="Family Contact",
            emergency_contact_phone="+923001234567",
            rating_avg=5.0,
            rides_completed=12
        )
        db.add(p_prof)

    await db.commit()

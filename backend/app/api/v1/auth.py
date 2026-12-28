import random
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_
from backend.app.core.database import get_db
from backend.app.core.security import (
    normalize_pakistan_phone, 
    generate_otp, 
    create_access_token, 
    create_refresh_token,
    get_password_hash,
    verify_password
)
from backend.app.core.config import settings
from backend.app.models.user import User, PassengerProfile
from backend.app.models.driver import DriverProfile
from backend.app.schemas.auth import (
    SendOTPRequest, 
    SendOTPResponse, 
    VerifyOTPRequest, 
    TokenResponse, 
    RegisterRequest,
    LoginRequest
)

router = APIRouter(prefix="/auth", tags=["Authentication"])

# In-memory OTP storage for development/pilot
OTP_STORE = {}

@router.post("/send-otp", response_model=SendOTPResponse)
async def send_otp(payload: SendOTPRequest):
    if not payload.phone_number and not payload.email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Must provide either mobile phone number or email address."
        )

    target = normalize_pakistan_phone(payload.phone_number) if payload.phone_number else payload.email.lower().strip()
    otp = generate_otp()
    OTP_STORE[target] = otp

    msg = f"OTP sent to mobile {target}" if payload.phone_number else f"OTP sent to email {target}"
    return SendOTPResponse(
        success=True,
        message=msg,
        target=target,
        development_otp=otp if settings.APP_ENV == "development" else None
    )

@router.post("/verify-otp", response_model=TokenResponse)
async def verify_otp(payload: VerifyOTPRequest, db: AsyncSession = Depends(get_db)):
    if not payload.phone_number and not payload.email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Must provide either mobile phone number or email address."
        )

    target = normalize_pakistan_phone(payload.phone_number) if payload.phone_number else payload.email.lower().strip()
    stored_otp = OTP_STORE.get(target)

    # In development mode, allow default pilot OTP '123456' as well as generated OTP
    is_valid = (payload.otp == stored_otp) or (settings.APP_ENV == "development" and payload.otp == "123456")
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired OTP code"
        )

    # Check if user exists by phone or email
    if payload.phone_number:
        result = await db.execute(select(User).where(User.phone_number == target))
    else:
        result = await db.execute(select(User).where(User.email == target))
    user = result.scalar_one_or_none()

    is_new_user = False
    if not user:
        is_new_user = True
        user = User(
            phone_number=target if payload.phone_number else None,
            email=target if payload.email else None,
            full_name=f"User {target[-6:]}",
            role="passenger",
            is_phone_verified=bool(payload.phone_number),
            is_email_verified=bool(payload.email)
        )
        db.add(user)
        await db.flush()

        passenger = PassengerProfile(user_id=user.id)
        db.add(passenger)
        await db.commit()
        await db.refresh(user)

    token_data = {"sub": user.id, "identifier": target, "role": user.role}
    return TokenResponse(
        access_token=create_access_token(token_data),
        refresh_token=create_refresh_token(token_data),
        user_id=user.id,
        role=user.role,
        full_name=user.full_name,
        email=user.email,
        phone_number=user.phone_number,
        is_profile_complete=not is_new_user
    )

@router.post("/register", response_model=TokenResponse)
async def register_user(payload: RegisterRequest, db: AsyncSession = Depends(get_db)):
    if not payload.phone_number and not payload.email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Registration requires either a Pakistani mobile phone number (+92) or email address."
        )

    norm_phone = normalize_pakistan_phone(payload.phone_number) if payload.phone_number else None
    norm_email = payload.email.lower().strip() if payload.email else None

    # Check duplicates
    conditions = []
    if norm_phone:
        conditions.append(User.phone_number == norm_phone)
    if norm_email:
        conditions.append(User.email == norm_email)

    if conditions:
        result = await db.execute(select(User).where(or_(*conditions)))
        existing = result.scalar_one_or_none()
        if existing:
            field = "Mobile phone" if (norm_phone and existing.phone_number == norm_phone) else "Email"
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"{field} is already registered.")

    hashed = get_password_hash(payload.password) if payload.password else None

    user = User(
        phone_number=norm_phone,
        email=norm_email,
        full_name=payload.full_name,
        role=payload.role,
        language=payload.language,
        city=payload.city or "Lahore",
        hashed_password=hashed,
        is_phone_verified=bool(norm_phone),
        is_email_verified=bool(norm_email)
    )
    db.add(user)
    await db.flush()

    if payload.role == "driver":
        driver = DriverProfile(
            user_id=user.id,
            cnic_number=f"35202-TEMP-{random.randint(1000, 9999)}",
            license_number="TEMP-LICENSE",
            city=payload.city or "Lahore"
        )
        db.add(driver)
    else:
        passenger = PassengerProfile(user_id=user.id)
        db.add(passenger)

    await db.commit()
    await db.refresh(user)

    identifier = user.phone_number or user.email or user.id
    token_data = {"sub": user.id, "identifier": identifier, "role": user.role}
    return TokenResponse(
        access_token=create_access_token(token_data),
        refresh_token=create_refresh_token(token_data),
        user_id=user.id,
        role=user.role,
        full_name=user.full_name,
        email=user.email,
        phone_number=user.phone_number,
        is_profile_complete=True
    )

@router.post("/login", response_model=TokenResponse)
async def login_user(payload: LoginRequest, db: AsyncSession = Depends(get_db)):
    ident = payload.identifier.strip()
    norm_phone = normalize_pakistan_phone(ident) if any(c.isdigit() for c in ident) and not "@" in ident else None
    norm_email = ident.lower() if "@" in ident else None

    query = select(User).where(
        or_(
            User.email == norm_email if norm_email else False,
            User.phone_number == norm_phone if norm_phone else False
        )
    )
    result = await db.execute(query)
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email/mobile or password")

    if user.hashed_password and not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email/mobile or password")

    token_data = {"sub": user.id, "identifier": ident, "role": user.role}
    return TokenResponse(
        access_token=create_access_token(token_data),
        refresh_token=create_refresh_token(token_data),
        user_id=user.id,
        role=user.role,
        full_name=user.full_name,
        email=user.email,
        phone_number=user.phone_number,
        is_profile_complete=True
    )

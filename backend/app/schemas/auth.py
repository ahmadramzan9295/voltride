from pydantic import BaseModel, Field, EmailStr
from typing import Optional

class SendOTPRequest(BaseModel):
    phone_number: Optional[str] = Field(None, example="+923001234567")
    email: Optional[str] = Field(None, example="user@example.com")

class SendOTPResponse(BaseModel):
    success: bool
    message: str
    target: str
    development_otp: Optional[str] = None # Returned in development mode

class VerifyOTPRequest(BaseModel):
    phone_number: Optional[str] = Field(None, example="+923001234567")
    email: Optional[str] = Field(None, example="user@example.com")
    otp: str = Field(..., min_length=4, max_length=6, example="123456")

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user_id: str
    role: str
    full_name: str
    email: Optional[str] = None
    phone_number: Optional[str] = None
    is_profile_complete: bool

class RegisterRequest(BaseModel):
    full_name: str = Field(..., example="Ahmad Ramzan")
    phone_number: Optional[str] = Field(None, example="+923001234567")
    email: Optional[str] = Field(None, example="ahmad@example.com")
    password: Optional[str] = Field(None, min_length=6, example="SecurePass123!")
    role: str = Field("passenger", example="passenger") # passenger or driver
    language: str = Field("en", example="en") # en or ur
    city: str = Field("Lahore", example="Lahore")

class LoginRequest(BaseModel):
    identifier: str = Field(..., example="user@example.com or +923001234567")
    password: str = Field(..., example="SecurePass123!")

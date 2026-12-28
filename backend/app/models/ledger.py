import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Float, Text
from backend.app.core.database import Base

class FinancialLedgerEntry(Base):
    __tablename__ = "financial_ledger_entries"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    ride_id = Column(String(36), ForeignKey("rides.id"), nullable=True, index=True)
    driver_id = Column(String(36), ForeignKey("driver_profiles.id"), nullable=True, index=True)
    
    account_type = Column(String(30), nullable=False) # driver_earnings, platform_commission, promo_discount, cash_collected, refund
    entry_type = Column(String(10), nullable=False) # credit, debit
    amount_pkr = Column(Float, nullable=False)
    description = Column(Text, nullable=False)
    
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

class DriverPayout(Base):
    __tablename__ = "driver_payouts"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    driver_id = Column(String(36), ForeignKey("driver_profiles.id"), nullable=False, index=True)
    amount_pkr = Column(Float, nullable=False)
    payout_method = Column(String(30), default="jazzcash", nullable=False) # jazzcash, easypaisa, bank_transfer
    account_identifier = Column(String(50), nullable=False) # mobile wallet number or IBAN
    status = Column(String(20), default="pending", nullable=False) # pending, processed, rejected
    processed_at = Column(DateTime(timezone=True), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

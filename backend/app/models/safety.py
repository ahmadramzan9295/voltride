import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Float, Text, JSON
from sqlalchemy.orm import relationship
from backend.app.core.database import Base

class SafetyIncident(Base):
    __tablename__ = "safety_incidents"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    ride_id = Column(String(36), ForeignKey("rides.id"), nullable=True, index=True)
    reported_by_user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    
    incident_type = Column(String(30), nullable=False) # sos_emergency, route_deviation, harassment, accident, vehicle_breakdown
    severity = Column(String(20), default="high", nullable=False) # low, medium, high, critical_emergency
    status = Column(String(20), default="open", nullable=False) # open, investigating, resolved, escalated_to_law_enforcement
    
    description = Column(Text, nullable=False)
    incident_lat = Column(Float, nullable=True)
    incident_lng = Column(Float, nullable=True)
    resolution_notes = Column(Text, nullable=True)
    
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    resolved_at = Column(DateTime(timezone=True), nullable=True)

class SupportTicket(Base):
    __tablename__ = "support_tickets"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    category = Column(String(50), nullable=False) # fare_dispute, lost_item, app_issue, driver_behavior, general
    subject = Column(String(150), nullable=False)
    status = Column(String(20), default="open", nullable=False) # open, in_progress, resolved, closed
    priority = Column(String(20), default="medium", nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    messages = relationship("TicketMessage", back_populates="ticket", cascade="all, delete-orphan")

class TicketMessage(Base):
    __tablename__ = "ticket_messages"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    ticket_id = Column(String(36), ForeignKey("support_tickets.id", ondelete="CASCADE"), nullable=False)
    sender_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    is_staff = Column(String(5), default="false", nullable=False)
    message = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    ticket = relationship("SupportTicket", back_populates="messages")

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    admin_user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    action = Column(String(100), nullable=False) # approve_driver, approve_ev, update_pricing, refund_ride, suspend_driver
    target_entity = Column(String(50), nullable=False)
    target_id = Column(String(36), nullable=False)
    reason = Column(Text, nullable=False) # Admin reason is mandatory for compliance
    changes_json = Column(JSON, nullable=True)
    ip_address = Column(String(45), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

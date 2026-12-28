from datetime import datetime, timezone
from typing import Optional, Dict, Any, Tuple
from sqlalchemy.ext.asyncio import AsyncSession
from backend.app.models.ride import Ride, RideRequest, RideStatusEvent

VALID_TRANSITIONS = {
    "driver_confirmed": ["driver_arriving", "driver_arrived", "cancelled_by_passenger", "cancelled_by_driver", "cancelled_by_operations"],
    "driver_arriving": ["driver_arrived", "cancelled_by_passenger", "cancelled_by_driver", "cancelled_by_operations"],
    "driver_arrived": ["passenger_verified", "cancelled_by_passenger", "cancelled_by_driver", "cancelled_by_operations"],
    "passenger_verified": ["in_progress", "cancelled_by_operations"],
    "in_progress": ["completed", "cancelled_by_operations"],
    "completed": [],
    "cancelled_by_passenger": [],
    "cancelled_by_driver": [],
    "cancelled_by_operations": []
}

class RideStateMachine:
    @staticmethod
    def is_transition_allowed(from_state: str, to_state: str) -> bool:
        allowed_next_states = VALID_TRANSITIONS.get(from_state, [])
        return to_state in allowed_next_states

    @staticmethod
    async def transition(
        db: AsyncSession,
        ride: Ride,
        to_state: str,
        actor_type: str, # passenger, driver, system, admin
        actor_id: str,
        reason: Optional[str] = None,
        pickup_pin_attempt: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None
    ) -> Tuple[bool, str]:
        current_state = ride.status

        # 1. Check basic transition legality
        if not RideStateMachine.is_transition_allowed(current_state, to_state):
            return False, f"Illegal state transition from '{current_state}' to '{to_state}'"

        # 2. Strict PIN verification rule: transitioning to passenger_verified requires correct PIN
        if to_state == "passenger_verified":
            if not ride.request or not ride.request.pickup_pin:
                return False, "Missing pickup verification PIN on ride request"
            if pickup_pin_attempt != ride.request.pickup_pin:
                return False, "Invalid 4-digit pickup PIN. Please verify with passenger."

        # 3. Update Ride timestamps and state
        now = datetime.now(timezone.utc)
        ride.status = to_state

        if to_state == "driver_arrived":
            ride.driver_arrived_at = now
        elif to_state == "in_progress":
            ride.started_at = now
        elif to_state == "completed":
            ride.completed_at = now
            ride.payment_status = "completed"
        elif to_state.startswith("cancelled_"):
            ride.cancelled_at = now
            ride.cancellation_reason = reason or "Cancelled by user"

        # 4. Create immutable status event audit trail
        event = RideStatusEvent(
            ride_id=ride.id,
            from_status=current_state,
            to_status=to_state,
            actor_type=actor_type,
            actor_id=actor_id,
            metadata_json=metadata or {}
        )
        db.add(event)
        await db.commit()
        await db.refresh(ride)

        return True, "State updated successfully"

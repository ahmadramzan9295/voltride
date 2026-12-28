import pytest
from backend.app.services.ride_state_machine import RideStateMachine, VALID_TRANSITIONS

def test_valid_state_transitions():
    assert RideStateMachine.is_transition_allowed("driver_confirmed", "driver_arriving") is True
    assert RideStateMachine.is_transition_allowed("driver_arriving", "driver_arrived") is True
    assert RideStateMachine.is_transition_allowed("driver_arrived", "passenger_verified") is True
    assert RideStateMachine.is_transition_allowed("passenger_verified", "in_progress") is True
    assert RideStateMachine.is_transition_allowed("in_progress", "completed") is True

def test_illegal_state_transitions():
    # Cannot jump from confirmed straight to in_progress without arriving and PIN verification
    assert RideStateMachine.is_transition_allowed("driver_confirmed", "in_progress") is False
    # Cannot complete a ride before it even starts
    assert RideStateMachine.is_transition_allowed("driver_confirmed", "completed") is False
    assert RideStateMachine.is_transition_allowed("driver_arrived", "completed") is False
    # Terminal state cannot transition anywhere
    assert RideStateMachine.is_transition_allowed("completed", "in_progress") is False
    assert RideStateMachine.is_transition_allowed("completed", "driver_confirmed") is False

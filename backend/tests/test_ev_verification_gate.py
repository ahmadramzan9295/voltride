import pytest
from backend.app.models.vehicle import ALLOWED_EV_CATEGORIES

def test_ev_allowed_categories():
    assert "electric_motorcycle" in ALLOWED_EV_CATEGORIES
    assert "electric_scooter" in ALLOWED_EV_CATEGORIES
    # Petrol / combustion categories are strictly forbidden
    assert "petrol_motorcycle" not in ALLOWED_EV_CATEGORIES
    assert "car" not in ALLOWED_EV_CATEGORIES
    assert "rickshaw" not in ALLOWED_EV_CATEGORIES

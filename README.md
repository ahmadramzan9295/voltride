# VoltRide

A ride-hailing prototype for electric motorcycles. The passenger can request a fare, negotiate a ride and confirm pickup. The backend coordinates driver matching, ride transitions and ledger entries.

## Inspect the backend

Start with [fare calculation](backend/app/services/fare_service.py), [matching](backend/app/services/matching_service.py), the [ride state machine](backend/app/services/ride_state_machine.py) and the [ledger](backend/app/services/ledger_service.py). The [apps directory](apps/) contains web and mobile interfaces.

## Run the backend tests

~~~sh
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt greenlet aiosqlite
python -m pytest -q backend/tests
~~~

The suite uses an in-memory database. The tests exercise backend behavior independently of the mobile apps and external services.

## Start the local API

Copy `.env.example` to `.env`, replace the signing secret and set local database credentials consistently. Start the database and cache, then launch the API in the activated environment.

~~~sh
docker compose up -d db redis
python -m uvicorn backend.app.main:app --reload
~~~

Open [API documentation](http://localhost:8000/docs). The seed accounts, mock verification and payment settings are for local development. Replace them and review authorization before exposing any service.

import json
from typing import Dict, List, Any
from fastapi import WebSocket

class WebSocketConnectionManager:
    def __init__(self):
        # Maps user_id -> active WebSocket connection
        self.active_connections: Dict[str, WebSocket] = {}

    async def connect(self, user_id: str, websocket: WebSocket):
        await websocket.accept()
        self.active_connections[user_id] = websocket

    def disconnect(self, user_id: str):
        if user_id in self.active_connections:
            del self.active_connections[user_id]

    async def send_personal_message(self, user_id: str, message: Dict[str, Any]):
        if user_id in self.active_connections:
            ws = self.active_connections[user_id]
            try:
                await ws.send_text(json.dumps(message))
            except Exception:
                self.disconnect(user_id)

    async def broadcast_to_drivers(self, driver_ids: List[str], event_type: str, data: Dict[str, Any]):
        payload = {"event": event_type, "data": data}
        for driver_id in driver_ids:
            await self.send_personal_message(driver_id, payload)

    async def notify_trip_participants(self, passenger_id: str, driver_id: str, event_type: str, data: Dict[str, Any]):
        payload = {"event": event_type, "data": data}
        await self.send_personal_message(passenger_id, payload)
        if driver_id:
            await self.send_personal_message(driver_id, payload)

ws_manager = WebSocketConnectionManager()

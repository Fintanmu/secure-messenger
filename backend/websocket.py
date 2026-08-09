from fastapi import WebSocket
class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[str, WebSocket] = {}
    async def connect(self, websocket: WebSocket, username: str):
        await websocket.accept()
        self.active_connections[username] = websocket
    def disconnect(self, username: str, websocket: WebSocket):
        if self.active_connections.get(username) == websocket:
            self.active_connections.pop(username, None)
    async def send_to_user(self, username: str, message: str):
        websocket = self.active_connections.get(username)
        if websocket:
            await websocket.send_text(message)
manager = ConnectionManager()    
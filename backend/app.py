from fastapi import FastAPI, Depends, HTTPException
from sqlalchemy.orm import Session
from database import Base, engine, get_db
import models
import schemas
import auth
import json
from fastapi import WebSocket, WebSocketDisconnect
from websocket import manager
from fastapi.middleware.cors import CORSMiddleware
Base.metadata.create_all(bind=engine)
app = FastAPI()
app.add_middleware( CORSMiddleware, allow_origins=["http://localhost:5173"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"], )
@app.get("/")
def read_root():
    return {"message": "Hello, World!"}
@app.post("/register")
def register(user: schemas.UserCreate, db: Session = Depends(get_db)):
    existing_user = db.query(models.User).filter(models.User.username == user.username).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    hashed_password = auth.hash_password(user.password)
    new_user = models.User(username=user.username, password_hash=hashed_password)
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return {"message": "User registered successfully", "user_id": new_user.id}
@app.post("/login")
def login(user: schemas.UserLogin, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.username == user.username).first()
    if not db_user or not auth.verify_password(user.password, db_user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    access_token = auth.create_access_token(data={"sub": db_user.username})
    return {"access_token": access_token, "token_type": "bearer"}
@app.websocket("/ws/{username}")
async def websocket_endpoint(
    websocket: WebSocket,
    username: str,
    db: Session = Depends(get_db)
):
    await manager.connect(websocket, username)
    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            recipient = message["recipient"]
            content = message["content"]
            new_message = models.Message(
                sender=username,
                receiver=recipient,
                content=content
            )
            db.add(new_message)
            db.commit()
            outgoing = json.dumps({"sender": username, "content": content})
            await manager.send_to_user(recipient, outgoing)

    except WebSocketDisconnect:
        manager.disconnect(username, websocket)
@app.get("/messages/{username}")
def get_messages(username: str, db: Session = Depends(get_db)):
    messages = db.query(models.Message).filter(
        (models.Message.sender == username) | (models.Message.receiver == username)
    ).all()
    return messages
@app.post("/users/public-key")
def set_public_key(data: schemas.PublicKeyUpdate, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == data.username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.public_key = data.public_key
    db.commit()
    return {"message": "Public key updated successfully"}
@app.get("/users/{username}/public-key")
def get_public_key(username: str, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == username).first()
    if not user or not user.public_key:
        raise HTTPException(status_code=404, detail="User not found")
    return {"public_key": user.public_key}
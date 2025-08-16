from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os

app = FastAPI(title="User Service", version="1.0.0")

# Environment-based CORS configuration
ENVIRONMENT = os.getenv('ENVIRONMENT', 'local')
if ENVIRONMENT == 'local':
    cors_origins = ["http://localhost:3000"]
else:
    cors_origins = ["*"]  # In production, set specific ALB/CloudFront URLs

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mock data
users_db = {}

class UserRegistration(BaseModel):
    email: str
    password: str
    first_name: str
    last_name: str

class UserLogin(BaseModel):
    email: str
    password: str

class UserProfile(BaseModel):
    user_id: str
    email: str
    first_name: str
    last_name: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user_profile: UserProfile

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "user-service"}

@app.post("/api/users/register")
async def register_user(user_data: UserRegistration):
    if user_data.email in users_db:
        raise HTTPException(status_code=400, detail="User already exists")
    
    users_db[user_data.email] = {
        "password": user_data.password,
        "first_name": user_data.first_name,
        "last_name": user_data.last_name
    }
    
    return {"message": "User registered successfully", "user_id": user_data.email}

@app.post("/api/users/login", response_model=TokenResponse)
async def login_user(login_data: UserLogin):
    if login_data.email not in users_db:
        raise HTTPException(status_code=404, detail="User not found")
    
    if users_db[login_data.email]["password"] != login_data.password:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user = users_db[login_data.email]
    user_profile = UserProfile(
        user_id=login_data.email,
        email=login_data.email,
        first_name=user["first_name"],
        last_name=user["last_name"]
    )
    
    return TokenResponse(
        access_token="mock-token-" + login_data.email,
        expires_in=3600,
        user_profile=user_profile
    )

if __name__ == "__main__":
    from uvicorn import run
    run(app, host="0.0.0.0", port=8000)
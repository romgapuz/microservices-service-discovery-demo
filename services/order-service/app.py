from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
import httpx
import os
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Order Service", version="1.0.0")

# Environment configuration
ENVIRONMENT = os.getenv('ENVIRONMENT', 'local')
USER_SERVICE_URL = os.getenv('USER_SERVICE_URL', 'http://localhost:8001')
PRODUCT_SERVICE_URL = os.getenv('PRODUCT_SERVICE_URL', 'http://localhost:8002')
# Removed payment and notification services - not needed for Service Connect demo

# Environment-based CORS configuration
if ENVIRONMENT == 'local':
    cors_origins = ["http://localhost:3000"]
else:
    cors_origins = ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class OrderItem(BaseModel):
    product_id: int
    quantity: int
    price: float

class Order(BaseModel):
    id: int
    user_id: str
    items: List[OrderItem]
    total: float
    status: str

orders_db = []
order_counter = 1

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "order-service"}

@app.post("/api/orders")
async def create_order(order_data: dict):
    global order_counter
    
    try:
        # Demonstrate Service Connect communication
        logger.info(f"Creating order with Service Connect communication")
        
        # Validate products exist (call product service via Service Connect)
        async with httpx.AsyncClient(timeout=30.0) as client:
            for item in order_data.get("items", []):
                logger.info(f"Calling product service at {PRODUCT_SERVICE_URL} for product {item['product_id']}")
                try:
                    response = await client.get(f"{PRODUCT_SERVICE_URL}/api/products/{item['product_id']}")
                    if response.status_code != 200:
                        logger.error(f"Product {item['product_id']} not found")
                        raise HTTPException(status_code=400, detail=f"Product {item['product_id']} not found")
                    logger.info(f"Product {item['product_id']} validated successfully")
                except httpx.RequestError as e:
                    logger.error(f"Failed to connect to product service: {str(e)}")
                    raise HTTPException(status_code=503, detail="Product service unavailable")
        
        order = Order(
            id=order_counter,
            user_id=order_data.get("user_id", "guest"),
            items=[OrderItem(**item) for item in order_data.get("items", [])],
            total=order_data.get("total", 0),
            status="confirmed"
        )
        
        orders_db.append(order)
        order_counter += 1
        
        logger.info(f"Order {order.id} created successfully with Service Connect")
        return {
            "message": "Order created via Service Connect", 
            "order_id": order.id,
            "service_communication": {
                "product_service_url": PRODUCT_SERVICE_URL,
                "user_service_url": USER_SERVICE_URL,
                "communication_method": "ECS Service Connect"
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Order creation failed: {str(e)}")
        raise HTTPException(status_code=500, detail="Order creation failed")

@app.get("/api/orders", response_model=List[Order])
async def get_orders():
    return orders_db

@app.get("/api/orders/test-service-connect")
async def test_service_connect():
    """Test endpoint to demonstrate Service Connect communication"""
    results = {}
    
    # Test connection to user service
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(f"{USER_SERVICE_URL}/health")
            results["user_service"] = {
                "status": "connected",
                "url": USER_SERVICE_URL,
                "response": response.json() if response.status_code == 200 else "error"
            }
    except Exception as e:
        results["user_service"] = {
            "status": "failed",
            "url": USER_SERVICE_URL,
            "error": str(e)
        }
    
    # Test connection to product service
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(f"{PRODUCT_SERVICE_URL}/health")
            results["product_service"] = {
                "status": "connected",
                "url": PRODUCT_SERVICE_URL,
                "response": response.json() if response.status_code == 200 else "error"
            }
    except Exception as e:
        results["product_service"] = {
            "status": "failed",
            "url": PRODUCT_SERVICE_URL,
            "error": str(e)
        }
    
    return {
        "message": "Service Connect communication test",
        "environment": ENVIRONMENT,
        "service_connections": results
    }

if __name__ == "__main__":
    from uvicorn import run
    run(app, host="0.0.0.0", port=8000)
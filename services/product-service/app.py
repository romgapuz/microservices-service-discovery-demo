from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import List
import os
import boto3

app = FastAPI(title="Product Service", version="1.0.0")

# Environment configuration
ENVIRONMENT = os.getenv('ENVIRONMENT', 'local')

# Mount static files only in local environment
if ENVIRONMENT == 'local':
    images_dir = "../../images"
    if os.path.exists(images_dir):
        app.mount("/images", StaticFiles(directory=images_dir), name="images")
    pass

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

class Product(BaseModel):
    id: int
    name: str
    description: str
    price: float
    category: str
    image_url: str
    stock: int

# Generate hundreds of products
product_data = {
    "Laptops": [
        ("Gaming Laptop RTX 4080", "High-performance gaming laptop", 1899.99),
        ("Business Laptop", "Professional laptop for work", 899.99),
        ("Ultrabook", "Thin and light ultrabook", 1299.99),
        ("MacBook Pro", "Apple MacBook Pro 16-inch", 2499.99),
        ("Chromebook", "Affordable Chromebook", 299.99),
    ],
    "Mobile": [
        ("iPhone 15 Pro", "Latest iPhone with titanium design", 999.99),
        ("Samsung Galaxy S24", "Android flagship phone", 899.99),
        ("Google Pixel 8", "Pure Android experience", 699.99),
        ("OnePlus 12", "Fast charging flagship", 799.99),
        ("Budget Android", "Affordable smartphone", 199.99),
    ],
    "Audio": [
        ("AirPods Pro", "Apple wireless earbuds", 249.99),
        ("Sony WH-1000XM5", "Noise-cancelling headphones", 399.99),
        ("Bluetooth Speaker", "Portable wireless speaker", 89.99),
        ("Gaming Headset", "RGB gaming headphones", 129.99),
        ("Studio Monitors", "Professional audio monitors", 299.99),
    ],
    "Wearables": [
        ("Apple Watch Series 9", "Latest Apple smartwatch", 399.99),
        ("Samsung Galaxy Watch", "Android smartwatch", 329.99),
        ("Fitness Tracker", "Basic fitness tracking", 99.99),
        ("Smart Ring", "Health monitoring ring", 299.99),
        ("VR Headset", "Virtual reality headset", 499.99),
    ],
    "Accessories": [
        ("Wireless Charger", "Fast wireless charging pad", 39.99),
        ("USB-C Hub", "Multi-port USB-C adapter", 79.99),
        ("Phone Case", "Protective phone case", 24.99),
        ("Screen Protector", "Tempered glass protector", 14.99),
        ("Power Bank", "Portable battery pack", 49.99),
    ]
}

products_db = []
product_id = 1

for category, items in product_data.items():
    for i, (name, desc, base_price) in enumerate(items):
        for variant in range(20):  # 20 variants per product type
            variant_name = f"{name} {['Pro', 'Max', 'Ultra', 'Plus', 'SE', 'Mini', 'Air', 'Studio', 'Elite', 'Premium', 'Standard', 'Lite', 'Advanced', 'Professional', 'Gaming', 'Business', 'Home', 'Travel', 'Sport', 'Classic'][variant]}"
            price = base_price + (variant * 50) - 200 + (variant % 3 * 100)
            stock = 5 + (variant % 15)
            
            # Set image URL based on environment
            if ENVIRONMENT == 'local':
                local_image = f"../../images/product_{product_id}.jpg"
                if os.path.exists(local_image):
                    image_url = f"http://localhost:8002/images/product_{product_id}.jpg"
                else:
                    image_url = f"https://via.placeholder.com/300x200/667eea/ffffff?text=Product+{product_id}"
            else:
                # Use CloudFront for AWS
                cloudfront_domain = os.getenv('CLOUDFRONT_DOMAIN', '')
                if cloudfront_domain:
                    image_url = f"https://{cloudfront_domain}/products/product_{product_id}.jpg"
                else:
                    # Fallback to placeholder if no CloudFront domain
                    image_url = f"https://via.placeholder.com/300x200/667eea/ffffff?text=Product+{product_id}"
            
            products_db.append(Product(
                id=product_id,
                name=variant_name,
                description=f"{desc} - {variant_name.split()[-1]} edition",
                price=round(max(price, 29.99), 2),
                category=category,
                image_url=image_url,
                stock=stock
            ))
            product_id += 1

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "product-service"}

@app.get("/api/products", response_model=List[Product])
async def get_products(category: str = None, search: str = None, limit: int = 50, offset: int = 0):
    filtered_products = products_db
    
    if category and category != "All":
        filtered_products = [p for p in filtered_products if p.category == category]
    
    if search:
        search_lower = search.lower()
        filtered_products = [p for p in filtered_products if 
                           search_lower in p.name.lower() or 
                           search_lower in p.description.lower()]
    
    return filtered_products[offset:offset + limit]

@app.get("/api/categories")
async def get_categories():
    return list(set(p.category for p in products_db))

@app.get("/api/products/{product_id}", response_model=Product)
async def get_product(product_id: int):
    for product in products_db:
        if product.id == product_id:
            return product
    raise HTTPException(status_code=404, detail="Product not found")

if __name__ == "__main__":
    from uvicorn import run
    run(app, host="0.0.0.0", port=8000)
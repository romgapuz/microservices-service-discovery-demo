# Microservices Service Discovery Demo

Microservices service discovery demonstration of **AWS ECS Fargate**, **ECS Service Connect**, and **AWS Cloud Map** using a simple ecommerce microservices architecture.

## Key AWS Technologies Demonstrated
- **ECS Fargate**: Serverless container orchestration
- **ECS Service Connect**: Service mesh for inter-service communication
- **AWS Cloud Map**: Service discovery and DNS-based routing
- **Application Load Balancer**: External traffic routing to ECS services
- **CloudFront**: CDN for serving product images
- **S3**: Storage for product images with secure access
- **CloudFormation**: Infrastructure as Code deployment

## ECS Service Connect Architecture

```
┌─────────────────┐
│   React Web     │
│   Application   │
└─────────┬───────┘
          │
┌─────────────────────┐
│ Application Load    │  ← External traffic entry point
│ Balancer (ALB)      │
└─────────┬───────────┘
          │
┌─────────────────────┐
│  ECS Service        │  ← Service mesh for inter-service communication
│  Connect Proxy      │
└─────────┬───────────┘
          │
    ┌─────┼─────┐
    │     │     │
┌───▼──┐ ┌▼───┐ ┌▼────┐
│User  │ │Prod│ │Order│  ← ECS Fargate services
│Svc   │ │Svc │ │Svc  │
└──────┘ └────┘ └─────┘
    │     │     │
    └─────┼─────┘
          │
┌─────────────────────┐
│   AWS Cloud Map     │  ← Service discovery registry
│   Service Registry  │
└─────────────────────┘

## Demo Services

Simple microservices to demonstrate ECS Service Connect communication:

1. **User Service**: Basic user management with mock authentication (port 8001)
2. **Product Service**: Product catalog with CloudFront image delivery (port 8002) 
3. **Order Service**: Order processing with service-to-service calls (port 8003)
4. **Frontend**: React web application served via nginx (port 80)

Each service demonstrates:
- **Service registration** with AWS Cloud Map
- **Inter-service communication** via ECS Service Connect
- **Health checks** and service discovery
- **Load balancing** across service instances
- **Environment-aware configuration** (local vs AWS)

## ECS Service Connect Features Demonstrated

### Service Discovery
- **AWS Cloud Map** integration for service registration
- **DNS-based service resolution** within the ECS cluster
- **Automatic service health monitoring**

### Inter-Service Communication
- **ECS Service Connect proxy** handles service mesh
- **Load balancing** between service instances
- **Circuit breaker** patterns for resilience
- **Service-to-service calls** without hardcoded IPs

### ECS Fargate Benefits
- **Serverless containers** - no EC2 management
- **Auto-scaling** based on CPU/memory metrics
- **Task-level isolation** and security
- **Integration** with ALB for external access

## Quick Start

### Prerequisites
- AWS CLI configured with appropriate permissions
- Docker installed and running
- Node.js 18+ (for frontend development)
- Python 3.9+ (for local development)

### Deployment

#### Windows
```cmd
deploy-windows.bat
```

#### macOS/Linux
```bash
./deploy-unix.sh
```

The deployment script demonstrates:
1. **ECR repositories** for container image storage
2. **Docker image builds** and pushes to ECR (including frontend)
3. **CloudFormation deployment** of ECS infrastructure
4. **ECS Service Connect configuration** for service mesh
5. **Cloud Map service registration** and discovery
6. **S3 bucket creation** for product images
7. **CloudFront distribution** for image delivery
8. **Product image upload** to S3

### Local Development

#### Quick Start (Recommended)

**Windows:**
```cmd
run-local-windows.bat
```

**macOS/Linux:**
```bash
./run-local-unix.sh
```



#### Manual Setup

**Backend Services:**
```bash
# User Service
cd services/user-service
pip install -r requirements.txt
uvicorn app:app --reload --port 8001

# Product Service
cd services/product-service
pip install -r requirements.txt
uvicorn app:app --reload --port 8002

# Order Service
cd services/order-service
pip install -r requirements.txt
uvicorn app:app --reload --port 8003
```

**Frontend:**
```bash
cd frontend
npm install
npm start
```

#### Service URLs
- Frontend: http://localhost:3000
- User Service: http://localhost:8001
- Product Service: http://localhost:8002
- Order Service: http://localhost:8003

#### Service Communication Testing
Services communicate via ECS Service Connect in AWS. Test inter-service calls:
- Order Service → User Service (user validation)
- Order Service → Product Service (inventory check)
- Frontend → All services (API calls)
- All services registered in Cloud Map for discovery

#### Product Images
Run the image download script to get product images:
```bash
cd scripts
python download-images.py
```

## Project Structure

```
├── infrastructure/          # CloudFormation templates
│   ├── main.yaml           # VPC, ECS Cluster, Cloud Map namespace
│   └── ecs-services.yaml   # ECS services with Service Connect
├── services/               # Demo microservices
│   ├── user-service/       # Simple user service
│   ├── product-service/    # Product catalog service
│   └── order-service/      # Order service with inter-service calls
├── frontend/               # React web application
│   ├── src/
│   │   ├── components/     # Reusable React components
│   │   ├── contexts/       # React context providers
│   │   ├── pages/          # Page components
│   │   └── App.js          # Main application component
│   └── package.json
├── scripts/                # Deployment and utility scripts
│   ├── download-images.py  # Download product images
│   ├── download-images.bat # Windows image download script
│   └── run-local.bat      # Local development script
├── images/                 # Product images (generated)
│   └── ATTRIBUTION.txt    # Image license information
├── docs/                   # Documentation
│   ├── API.md             # API documentation
│   ├── ARCHITECTURE.md    # Architecture overview
│   ├── DEPLOYMENT.md      # Detailed deployment guide
│   ├── SECURITY.md        # Security considerations
│   └── SERVICE-CONNECT.md # ECS Service Connect & Cloud Map guide
├── deploy-windows.bat      # Windows deployment script
├── deploy-unix.sh          # Unix/Linux deployment script
├── cleanup-unix.sh         # Cleanup script
├── LICENSE                 # MIT License
└── README.md              # This file
```

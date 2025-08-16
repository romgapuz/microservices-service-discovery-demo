# ECS Service Connect & AWS Cloud Map Implementation

## Overview

This project demonstrates **ECS Service Connect** and **AWS Cloud Map** for service-to-service communication in a microservices architecture. ECS Service Connect provides a service mesh that handles service discovery, load balancing, and traffic routing between containerized services.

## Architecture Components

### AWS Cloud Map
- **Private DNS Namespace**: `dev.ecommerce.local`
- **Service Discovery**: Automatic registration of service endpoints
- **Health Monitoring**: Built-in health checks for service instances

### ECS Service Connect
- **Service Mesh**: Envoy proxy sidecar for each service
- **Load Balancing**: Automatic load balancing across service instances
- **DNS Resolution**: Service-to-service communication via DNS names

## Service Communication Flow

```
┌─────────────────┐    HTTP Request     ┌─────────────────┐
│   Order Service │ ──────────────────> │ Product Service │
│                 │  product-service:8000│                 │
└─────────────────┘                     └─────────────────┘
         │                                       │
         │                                       │
    ┌────▼────┐                             ┌────▼────┐
    │ Envoy   │                             │ Envoy   │
    │ Proxy   │                             │ Proxy   │
    └────┬────┘                             └────┬────┘
         │                                       │
         └───────────────┬───────────────────────┘
                         │
                ┌────────▼────────┐
                │ ECS Service     │
                │ Connect Mesh    │
                └─────────────────┘
                         │
                ┌────────▼────────┐
                │ AWS Cloud Map   │
                │ Service Registry│
                └─────────────────┘
```

## Configuration Details

### 1. Cloud Map Namespace

**Infrastructure (main.yaml):**
```yaml
ServiceDiscoveryNamespace:
  Type: AWS::ServiceDiscovery::PrivateDnsNamespace
  Properties:
    Name: dev.ecommerce.local
    Vpc: !Ref VPC

ServiceConnectNamespace:
  Type: AWS::ServiceDiscovery::HttpNamespace
  Properties:
    Name: dev-ecommerce
```

### 2. ECS Cluster Configuration

```yaml
ECSCluster:
  Type: AWS::ECS::Cluster
  Properties:
    ClusterName: dev-ecommerce-cluster
    ServiceConnectDefaults:
      Namespace: !Ref ServiceConnectNamespace
```

### 3. Service Connect Configuration

**Each ECS Service:**
```yaml
ServiceConnectConfiguration:
  Enabled: true
  Namespace:
    Fn::ImportValue: !Sub '${Environment}-ServiceConnect-Namespace'
  Services:
    - PortName: product-service
      DiscoveryName: product-service
      ClientAliases:
        - Port: 8000
          DnsName: product-service
```

## Service-to-Service Communication Examples

### 1. Order Service → Product Service

**Order Service Code:**
```python
# Environment variable configuration
PRODUCT_SERVICE_URL = os.getenv('PRODUCT_SERVICE_URL', 'http://product-service:8000')

# Service-to-service call
async with httpx.AsyncClient(timeout=30.0) as client:
    response = await client.get(f"{PRODUCT_SERVICE_URL}/api/products/{product_id}")
```

**ECS Task Definition:**
```yaml
Environment:
  - Name: PRODUCT_SERVICE_URL
    Value: http://product-service:8000
```

**Communication Flow:**
1. Order service makes HTTP request to `http://product-service:8000`
2. ECS Service Connect Envoy proxy intercepts the request
3. Proxy resolves `product-service` via Cloud Map
4. Request is load-balanced to available product service instances
5. Response is returned through the same proxy chain

### 2. Order Service → User Service

**Order Service Code:**
```python
USER_SERVICE_URL = os.getenv('USER_SERVICE_URL', 'http://user-service:8000')

# User validation call
response = await client.get(f"{USER_SERVICE_URL}/health")
```

**Communication Flow:**
- Same pattern as product service
- DNS name: `user-service:8000`
- Automatic service discovery and load balancing

## DNS Resolution

### Service Names
- **user-service**: Resolves to user service instances
- **product-service**: Resolves to product service instances  
- **order-service**: Resolves to order service instances

### Port Mapping
- All backend services expose port **8000**
- Frontend service exposes port **80**
- Service Connect handles port mapping automatically

## Load Balancing

### Automatic Load Balancing
- **Round-robin** distribution across healthy instances
- **Health check** integration with ECS service health
- **Automatic failover** to healthy instances

### Service Scaling
```yaml
DesiredCount: 2  # Each service runs 2 instances
```
- Requests automatically distributed across both instances
- No application code changes needed for scaling

## Health Checks

### Service Health Endpoints
```python
@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "product-service"}
```

### ECS Health Check Integration
- Service Connect monitors `/health` endpoints
- Unhealthy instances removed from load balancing
- Automatic re-registration when healthy

## Testing Service Communication

### Built-in Test Endpoint
```bash
curl http://your-alb/api/orders/test-service-connect
```

**Response:**
```json
{
  "message": "Service Connect communication test",
  "environment": "aws",
  "service_connections": {
    "user_service": {
      "status": "connected",
      "url": "http://user-service:8000",
      "response": {"status": "healthy", "service": "user-service"}
    },
    "product_service": {
      "status": "connected", 
      "url": "http://product-service:8000",
      "response": {"status": "healthy", "service": "product-service"}
    }
  }
}
```

## Benefits Demonstrated

### 1. Service Discovery
- **No hardcoded IPs**: Services use DNS names
- **Automatic registration**: New instances automatically discoverable
- **Dynamic updates**: Service registry updates in real-time

### 2. Load Balancing
- **Zero configuration**: Automatic load balancing
- **Health-aware**: Only routes to healthy instances
- **Scalable**: Works with any number of service instances

### 3. Observability
- **Built-in metrics**: Service Connect provides connection metrics
- **Health monitoring**: Integrated health checking
- **Traffic routing**: Intelligent traffic management

### 4. Security
- **Private communication**: Services communicate within VPC
- **No external exposure**: Backend services not directly accessible
- **Encrypted traffic**: Service mesh handles encryption

## Troubleshooting

### Common Issues

1. **DNS Resolution Failures**
   - Check Service Connect namespace configuration
   - Verify service registration in Cloud Map

2. **Connection Timeouts**
   - Increase httpx client timeout
   - Check security group rules (port 8000)

3. **Service Discovery Issues**
   - Verify ECS service health
   - Check Cloud Map service registry

### Debug Commands

```bash
# Check service registration
aws servicediscovery list-services --region us-east-1

# Check ECS service status
aws ecs describe-services --cluster dev-ecommerce-cluster --services product-service

# Test connectivity
curl http://your-alb/api/orders/test-service-connect
```

## Environment Differences

### Local Development
- Services communicate via `localhost:port`
- No Service Connect (direct HTTP calls)
- Manual service startup required

### AWS Deployment
- Services communicate via DNS names
- ECS Service Connect handles routing
- Automatic service discovery and load balancing

This implementation showcases how ECS Service Connect simplifies microservices communication by providing automatic service discovery, load balancing, and health monitoring without requiring application code changes.
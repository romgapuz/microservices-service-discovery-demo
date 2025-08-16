# Architecture Documentation

## Overview

This ecommerce application is built using a microservices architecture pattern, deployed on AWS using containerized services. The system is designed to be scalable, maintainable, and resilient.

## High-Level Architecture

```
┌─────────────────┐    ┌─────────────────┐
│   React Web     │    │   Mobile Apps   │
│   Application   │    │  (via REST API) │
└─────────┬───────┘    └─────────┬───────┘
          │                      │
          └──────────┬───────────┘
                     │
          ┌─────────────────────┐
          │   Application       │
          │   Load Balancer     │
          └─────────┬───────────┘
                    │
    ┌───────────────┼───────────────┐
    │               │               │
┌───▼────┐    ┌────▼────┐    ┌────▼────┐
│Product │    │  User   │    │ Order   │
│Service │    │ Service │    │ Service │
└───┬────┘    └────┬────┘    └────┬────┘
    │              │              │
    └──────────────┼──────────────┘
                   │
        ┌─────────────────────┐
        │   RDS PostgreSQL    │
        └─────────────────────┘
```

## Technology Stack

### Frontend
- **React 18**: Modern web application framework
- **Material-UI**: Component library for consistent UI
- **React Router**: Client-side routing
- **Axios**: HTTP client for API communication
- **Context API**: State management

### Backend Services
- **FastAPI**: Modern Python web framework
- **Uvicorn**: ASGI server
- **AsyncPG**: Asynchronous PostgreSQL driver
- **Pydantic**: Data validation and serialization
- **Boto3**: AWS SDK for Python

### Infrastructure
- **AWS ECS Fargate**: Serverless container hosting
- **AWS RDS PostgreSQL**: Managed relational database
- **AWS Cognito**: User authentication and management
- **AWS S3**: Object storage for product images
- **AWS Cloud Map**: Service discovery
- **ECS Service Connect**: Service mesh for inter-service communication
- **Application Load Balancer**: Traffic distribution
- **CloudFormation**: Infrastructure as Code

## Microservices Design

### Service Boundaries

Each microservice is designed around business capabilities:

1. **User Service**: Handles user authentication, registration, and profile management
2. **Product Service**: Manages product catalog, inventory, and images
3. **Order Service**: Processes orders, coordinates with other services
4. **Payment Service**: Handles payment processing (mocked)
5. **Notification Service**: Sends notifications to users (mocked)

### Communication Patterns

#### Synchronous Communication
- **HTTP/REST**: External client communication via Application Load Balancer
- **Service-to-Service**: Direct HTTP calls using ECS Service Connect for service discovery

#### Asynchronous Communication
- **Event-driven**: Future enhancement could include SQS/SNS for event publishing

### Data Management

#### Database per Service
Each service has its own database schema within the shared PostgreSQL instance:
- **User Service**: User profiles and authentication data (managed by Cognito)
- **Product Service**: Product catalog, categories, inventory
- **Order Service**: Orders, order items, order history

#### Shared Database Considerations
While using a shared database instance, each service maintains its own tables and doesn't directly access other services' data.

## AWS Infrastructure Components

### Networking
- **VPC**: Isolated network environment
- **Public Subnets**: ALB and NAT Gateway
- **Private Subnets**: ECS services and RDS
- **Internet Gateway**: Internet access for public subnets
- **NAT Gateway**: Outbound internet access for private subnets

### Security
- **Security Groups**: Network-level firewall rules
- **IAM Roles**: Service permissions and access control
- **Cognito**: User authentication and JWT token management

### Container Orchestration
- **ECS Cluster**: Container orchestration platform
- **ECS Services**: Service definitions and desired state
- **Task Definitions**: Container specifications
- **Service Connect**: Service mesh for inter-service communication

### Storage
- **RDS PostgreSQL**: Primary data storage
- **S3**: Product image storage with public read access
- **ECR**: Container image registry

### Load Balancing
- **Application Load Balancer**: Layer 7 load balancing
- **Target Groups**: Health checks and traffic routing
- **Listener Rules**: Path-based routing to services

## Service Discovery and Communication

### ECS Service Connect
- Provides service mesh capabilities
- Automatic service discovery within the cluster
- Load balancing between service instances
- Health checking and circuit breaking

### Service Communication Flow
1. External requests → ALB → ECS Service
2. Inter-service calls → Service Connect → Target Service
3. Database access → RDS PostgreSQL

## Scalability Considerations

### Horizontal Scaling
- **ECS Services**: Can scale task count based on demand
- **Database**: RDS can be scaled vertically or with read replicas
- **Load Balancer**: Automatically scales with traffic

### Auto Scaling (Future Enhancement)
- ECS Service Auto Scaling based on CPU/memory metrics
- Application Load Balancer scaling
- RDS read replicas for read-heavy workloads

## Security Architecture

### Authentication Flow
1. User registers/logs in via Cognito
2. Cognito returns JWT access token
3. Frontend includes token in API requests
4. Services validate JWT tokens

### Network Security
- Services in private subnets (no direct internet access)
- Security groups with minimal required access
- Database accessible only from ECS services

### Data Security
- RDS encryption at rest
- HTTPS for all external communication (production)
- JWT tokens for API authentication

## Monitoring and Observability

### Logging
- **CloudWatch Logs**: Centralized logging for all services
- **Structured Logging**: JSON format for better searchability

### Metrics
- **ECS Metrics**: CPU, memory, task health
- **ALB Metrics**: Request count, latency, error rates
- **RDS Metrics**: Database performance and connections

### Health Checks
- **Service Health**: `/health` endpoints for each service
- **Load Balancer Health**: ALB target group health checks
- **Database Health**: Connection and query monitoring

## Development and Deployment

### CI/CD Pipeline (Future Enhancement)
1. Code commit triggers build
2. Docker images built and pushed to ECR
3. CloudFormation stack updated
4. ECS services updated with new images
5. Health checks verify deployment

### Environment Management
- **Infrastructure as Code**: CloudFormation templates
- **Environment Variables**: Service configuration
- **Secrets Management**: AWS Secrets Manager (future enhancement)

## Data Flow Examples

### User Registration
1. Frontend → User Service → Cognito
2. User Service creates user in Cognito
3. Response with user ID returned

### Product Browsing
1. Frontend → Product Service
2. Product Service queries database
3. Returns product list with S3 image URLs

### Order Processing
1. Frontend → Order Service
2. Order Service validates user (User Service)
3. Order Service checks inventory (Product Service)
4. Order Service processes payment (Payment Service)
5. Order Service updates inventory (Product Service)
6. Order Service sends notification (Notification Service)
7. Order confirmation returned

## Performance Considerations

### Database Optimization
- Indexed columns for common queries
- Connection pooling in services
- Async database operations

### Caching (Future Enhancement)
- Redis/ElastiCache for session data
- CDN for static assets
- Application-level caching

### API Optimization
- Pagination for large result sets
- Compression for API responses
- Async processing for heavy operations

## Fault Tolerance

### Service Resilience
- Health checks and automatic restarts
- Circuit breaker pattern (future enhancement)
- Retry logic with exponential backoff

### Data Resilience
- RDS automated backups
- Multi-AZ deployment (production)
- Point-in-time recovery

### Network Resilience
- Multiple availability zones
- Load balancer health checks
- Service mesh routing

## Future Enhancements

### Technical Improvements
1. **Event-Driven Architecture**: SQS/SNS for async communication
2. **Caching Layer**: Redis for session and data caching
3. **API Gateway**: Centralized API management
4. **Service Mesh**: Istio or AWS App Mesh
5. **Monitoring**: Distributed tracing with X-Ray

### Business Features
1. **Search Service**: Elasticsearch for product search
2. **Recommendation Service**: ML-based product recommendations
3. **Inventory Service**: Real-time inventory management
4. **Analytics Service**: Business intelligence and reporting

### Security Enhancements
1. **OAuth2/OIDC**: Enhanced authentication flows
2. **API Rate Limiting**: Prevent abuse
3. **WAF**: Web Application Firewall
4. **Secrets Management**: AWS Secrets Manager integration

This architecture provides a solid foundation for a scalable ecommerce platform while maintaining flexibility for future enhancements and growth.

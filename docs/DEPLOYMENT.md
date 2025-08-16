# Deployment Guide

This guide walks you through deploying the ecommerce microservices application to AWS.

## Prerequisites

Before deploying, ensure you have:

1. **AWS CLI** installed and configured with appropriate permissions
2. **Docker** installed and running
3. **Node.js 18+** for the frontend
4. **Python 3.9+** for local development/testing

### Required AWS Permissions

Your AWS user/role needs permissions for:
- ECR (Elastic Container Registry)
- ECS (Elastic Container Service)
- CloudFormation
- VPC, EC2, RDS
- S3, Cognito
- IAM role creation
- Application Load Balancer

## Quick Deployment

### Windows
```cmd
deploy-windows.bat
```

### macOS/Linux
```bash
./deploy-unix.sh
```

## Manual Deployment Steps

If you prefer to deploy manually or need to troubleshoot:

### 1. Create ECR Repositories

```bash
aws ecr create-repository --repository-name ecommerce-user-service --region us-east-1
aws ecr create-repository --repository-name ecommerce-product-service --region us-east-1
aws ecr create-repository --repository-name ecommerce-order-service --region us-east-1
aws ecr create-repository --repository-name ecommerce-notification-service --region us-east-1
aws ecr create-repository --repository-name ecommerce-payment-service --region us-east-1
```

### 2. Build and Push Docker Images

Get your AWS Account ID:
```bash
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
```

Login to ECR:
```bash
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin $AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com
```

Build and push each service:

**User Service:**
```bash
cd services/user-service
docker build -t ecommerce-user-service .
docker tag ecommerce-user-service:latest $AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ecommerce-user-service:latest
docker push $AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ecommerce-user-service:latest
cd ../..
```

**Product Service:**
```bash
cd services/product-service
docker build -t ecommerce-product-service .
docker tag ecommerce-product-service:latest $AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ecommerce-product-service:latest
docker push $AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ecommerce-product-service:latest
cd ../..
```

**Order Service:**
```bash
cd services/order-service
docker build -t ecommerce-order-service .
docker tag ecommerce-order-service:latest $AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ecommerce-order-service:latest
docker push $AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ecommerce-order-service:latest
cd ../..
```

**Notification Service:**
```bash
cd services/notification-service
docker build -t ecommerce-notification-service .
docker tag ecommerce-notification-service:latest $AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ecommerce-notification-service:latest
docker push $AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ecommerce-notification-service:latest
cd ../..
```

**Payment Service:**
```bash
cd services/payment-service
docker build -t ecommerce-payment-service .
docker tag ecommerce-payment-service:latest $AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ecommerce-payment-service:latest
docker push $AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ecommerce-payment-service:latest
cd ../..
```

### 3. Deploy Infrastructure

```bash
aws cloudformation deploy \
    --template-file infrastructure/main.yaml \
    --stack-name dev-ecommerce-infrastructure \
    --parameter-overrides Environment=dev DBPassword=SecurePassword123! \
    --capabilities CAPABILITY_IAM \
    --region us-east-1
```

### 4. Deploy Services

```bash
aws cloudformation deploy \
    --template-file infrastructure/services.yaml \
    --stack-name dev-ecommerce-services \
    --parameter-overrides Environment=dev DBPassword=SecurePassword123! ImageTag=latest \
    --capabilities CAPABILITY_IAM \
    --region us-east-1
```

### 5. Get Deployment Outputs

```bash
aws cloudformation describe-stacks \
    --stack-name dev-ecommerce-infrastructure \
    --query "Stacks[0].Outputs" \
    --region us-east-1
```

## Post-Deployment Steps

### 1. Wait for Services to be Healthy

It takes 5-10 minutes for all services to start and pass health checks. You can monitor the status in the ECS console.

### 2. Test API Endpoints

Get the Application Load Balancer DNS from the CloudFormation outputs and test:

```bash
# Health checks
curl http://<ALB_DNS>/api/users/health
curl http://<ALB_DNS>/api/products/health
curl http://<ALB_DNS>/api/orders/health

# Register a test user
curl -X POST http://<ALB_DNS>/api/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "first_name": "Test",
    "last_name": "User"
  }'

# Login
curl -X POST http://<ALB_DNS>/api/users/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

### 3. Deploy Frontend

#### Option A: Run Locally
```bash
cd frontend
npm install
npm start
```

The frontend will be available at http://localhost:3000

#### Option B: Deploy to S3 (Static Website)
```bash
cd frontend
npm install
npm run build

# Create S3 bucket for frontend
aws s3 mb s3://your-ecommerce-frontend-bucket

# Upload build files
aws s3 sync build/ s3://your-ecommerce-frontend-bucket --delete

# Configure bucket for static website hosting
aws s3 website s3://your-ecommerce-frontend-bucket \
    --index-document index.html \
    --error-document error.html
```

### 4. Configure Frontend API URL

Update the frontend configuration to point to your ALB DNS:

In `frontend/package.json`, update the proxy setting:
```json
{
  "proxy": "http://<ALB_DNS>"
}
```

Or create a `.env` file in the frontend directory:
```
REACT_APP_API_URL=http://<ALB_DNS>
```

## Environment Configuration

### Development Environment
- Uses `dev` prefix for all resources
- Single AZ deployment for cost optimization
- Smaller instance sizes (t3.micro for RDS)

### Production Environment
To deploy to production:

1. Change the `ENVIRONMENT` variable to `prod`
2. Update instance sizes in CloudFormation templates
3. Enable Multi-AZ for RDS
4. Configure proper SSL certificates
5. Set up monitoring and logging

## Monitoring and Logging

### CloudWatch Logs
All services log to CloudWatch Logs groups:
- `/ecs/dev-user-service`
- `/ecs/dev-product-service`
- `/ecs/dev-order-service`
- `/ecs/dev-notification-service`
- `/ecs/dev-payment-service`

### ECS Service Monitoring
Monitor service health in the ECS console:
- Service status
- Task health
- CPU and memory utilization
- Load balancer health checks

### Application Load Balancer
Monitor ALB metrics:
- Request count
- Response times
- Error rates
- Target health

## Troubleshooting

### Common Issues

1. **Services not starting:**
   - Check CloudWatch logs for error messages
   - Verify environment variables are set correctly
   - Ensure database connection is working

2. **Database connection issues:**
   - Verify RDS instance is running
   - Check security group rules
   - Confirm database credentials

3. **Load balancer health checks failing:**
   - Ensure services are listening on port 8000
   - Check that `/health` endpoints are responding
   - Verify security group allows traffic from ALB

4. **Docker image push failures:**
   - Ensure you're logged into ECR
   - Check AWS credentials and permissions
   - Verify repository names match

### Useful Commands

Check ECS service status:
```bash
aws ecs describe-services \
    --cluster dev-ecommerce-cluster \
    --services dev-user-service \
    --region us-east-1
```

View CloudWatch logs:
```bash
aws logs tail /ecs/dev-user-service --follow --region us-east-1
```

Check ALB target health:
```bash
aws elbv2 describe-target-health \
    --target-group-arn <target-group-arn> \
    --region us-east-1
```

## Cleanup

To remove all resources:

```bash
# Delete services stack
aws cloudformation delete-stack \
    --stack-name dev-ecommerce-services \
    --region us-east-1

# Wait for services stack to be deleted
aws cloudformation wait stack-delete-complete \
    --stack-name dev-ecommerce-services \
    --region us-east-1

# Delete infrastructure stack
aws cloudformation delete-stack \
    --stack-name dev-ecommerce-infrastructure \
    --region us-east-1

# Delete ECR repositories (optional)
aws ecr delete-repository --repository-name ecommerce-user-service --force --region us-east-1
aws ecr delete-repository --repository-name ecommerce-product-service --force --region us-east-1
aws ecr delete-repository --repository-name ecommerce-order-service --force --region us-east-1
aws ecr delete-repository --repository-name ecommerce-notification-service --force --region us-east-1
aws ecr delete-repository --repository-name ecommerce-payment-service --force --region us-east-1
```

## Cost Optimization

To minimize costs:

1. Use smaller instance types for development
2. Stop/start ECS services when not needed
3. Use Spot instances for non-critical workloads
4. Set up CloudWatch billing alerts
5. Clean up unused resources regularly

## Security Considerations

1. **Database Security:**
   - Database is in private subnets
   - Security groups restrict access
   - Use strong passwords
   - Enable encryption at rest

2. **API Security:**
   - JWT tokens for authentication
   - HTTPS in production (add SSL certificate)
   - Input validation in all services

3. **Network Security:**
   - Services in private subnets
   - ALB in public subnets only
   - Security groups with minimal required access

4. **Secrets Management:**
   - Consider using AWS Secrets Manager for database passwords
   - Rotate credentials regularly
   - Don't hardcode secrets in code

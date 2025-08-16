#!/bin/bash

echo "========================================"
echo "ECS Service Connect & Cloud Map Demo"
echo "Deployment Script"
echo "========================================"

ENVIRONMENT=dev
AWS_REGION=us-east-1

echo
echo "Checking AWS CLI configuration..."
if ! aws sts get-caller-identity >/dev/null 2>&1; then
    echo "ERROR: AWS CLI not configured. Please run 'aws configure'"
    exit 1
fi

echo "Getting AWS Account ID..."
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
echo "AWS Account ID: $AWS_ACCOUNT_ID"

echo
echo "========================================"
echo "Step 1: Creating ECR Repositories"
echo "========================================"

echo "Creating ECR repository for user-service..."
aws ecr create-repository --repository-name ecommerce-user-service --region $AWS_REGION 2>/dev/null || echo "Repository already exists"

echo "Creating ECR repository for product-service..."
aws ecr create-repository --repository-name ecommerce-product-service --region $AWS_REGION 2>/dev/null || echo "Repository already exists"

echo "Creating ECR repository for order-service..."
aws ecr create-repository --repository-name ecommerce-order-service --region $AWS_REGION 2>/dev/null || echo "Repository already exists"

echo
echo "========================================"
echo "Step 2: Building and Pushing Docker Images"
echo "========================================"

echo "Logging into ECR..."
aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com

echo "Building user-service image..."
cd services/user-service
docker build -t ecommerce-user-service .
docker tag ecommerce-user-service:latest $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/ecommerce-user-service:latest
docker push $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/ecommerce-user-service:latest
cd ../..

echo "Building product-service image..."
cd services/product-service
docker build -t ecommerce-product-service .
docker tag ecommerce-product-service:latest $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/ecommerce-product-service:latest
docker push $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/ecommerce-product-service:latest
cd ../..

echo "Building order-service image..."
cd services/order-service
docker build -t ecommerce-order-service .
docker tag ecommerce-order-service:latest $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/ecommerce-order-service:latest
docker push $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/ecommerce-order-service:latest
cd ../..

echo
echo "========================================"
echo "Step 3: Deploying Infrastructure"
echo "========================================"

echo "Deploying main infrastructure (VPC, ECS Cluster, Cloud Map)..."
aws cloudformation deploy \
    --template-file infrastructure/main.yaml \
    --stack-name $ENVIRONMENT-ecommerce-infrastructure \
    --parameter-overrides Environment=$ENVIRONMENT \
    --capabilities CAPABILITY_IAM \
    --region $AWS_REGION

if [ $? -ne 0 ]; then
    echo "ERROR: Infrastructure deployment failed"
    exit 1
fi

echo
echo "========================================"
echo "Step 4: Deploying ECS Services"
echo "========================================"

echo "Deploying ECS services with Service Connect..."
aws cloudformation deploy \
    --template-file infrastructure/ecs-services.yaml \
    --stack-name $ENVIRONMENT-ecommerce-services \
    --parameter-overrides Environment=$ENVIRONMENT \
    --capabilities CAPABILITY_IAM \
    --region $AWS_REGION

if [ $? -ne 0 ]; then
    echo "ERROR: Services deployment failed"
    exit 1
fi

echo
echo "========================================"
echo "Deployment Complete!"
echo "========================================"

echo "Getting Load Balancer DNS..."
ALB_DNS=$(aws cloudformation describe-stacks --stack-name $ENVIRONMENT-ecommerce-infrastructure --query "Stacks[0].Outputs[?OutputKey=='LoadBalancerDNS'].OutputValue" --output text --region $AWS_REGION)

echo
echo "Application URL: http://$ALB_DNS"
echo
echo "Service Endpoints:"
echo "- User Service: http://$ALB_DNS/api/users/"
echo "- Product Service: http://$ALB_DNS/api/products/"
echo "- Order Service: http://$ALB_DNS/api/orders/"
echo
echo "ECS Service Connect Features:"
echo "- Services can communicate using DNS names (user-service, product-service, order-service)"
echo "- Load balancing across service instances"
echo "- Health monitoring and service discovery via Cloud Map"
echo "- Circuit breaker patterns for resilience"
echo
echo "Check AWS Console:"
echo "- ECS Cluster: $ENVIRONMENT-ecommerce-cluster"
echo "- Service Connect Namespace: $ENVIRONMENT-ecommerce"
echo "- Cloud Map Namespace: $ENVIRONMENT.ecommerce.local"
echo
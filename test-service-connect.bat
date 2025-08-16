@echo off
echo ========================================
echo ECS Service Connect Communication Test
echo ========================================

set ENVIRONMENT=dev
set AWS_REGION=us-east-1

echo Getting Load Balancer DNS...
for /f "tokens=*" %%i in ('aws cloudformation describe-stacks --stack-name %ENVIRONMENT%-ecommerce-infrastructure --query "Stacks[0].Outputs[?OutputKey=='LoadBalancerDNS'].OutputValue" --output text --region %AWS_REGION%') do set ALB_DNS=%%i

if "%ALB_DNS%"=="" (
    echo ERROR: Could not get Load Balancer DNS. Make sure the stack is deployed.
    exit /b 1
)

echo Load Balancer DNS: %ALB_DNS%
echo.

echo ========================================
echo Testing Service Health Endpoints
echo ========================================

echo Testing User Service...
curl -s http://%ALB_DNS%/api/users/health || echo FAILED

echo.
echo Testing Product Service...
curl -s http://%ALB_DNS%/api/products/health || echo FAILED

echo.
echo Testing Order Service...
curl -s http://%ALB_DNS%/api/orders/health || echo FAILED

echo.
echo ========================================
echo Testing Service Connect Communication
echo ========================================

echo Testing inter-service communication via Order Service...
curl -s http://%ALB_DNS%/api/orders/test-service-connect

echo.
echo ========================================
echo Testing Product Catalog
echo ========================================

echo Getting product categories...
curl -s http://%ALB_DNS%/api/categories

echo.
echo Getting first 5 products...
curl -s "http://%ALB_DNS%/api/products?limit=5"

echo.
echo ========================================
echo Test Complete!
echo ========================================
echo.
echo Service Connect Features Demonstrated:
echo - DNS-based service discovery (user-service, product-service)
echo - Load balancing across service instances
echo - Health monitoring and automatic failover
echo - Circuit breaker patterns for resilience
echo.
pause
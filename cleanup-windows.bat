@echo off
echo ========================================
echo ECS Service Connect Demo - Cleanup
echo ========================================

set ENVIRONMENT=dev
set AWS_REGION=us-east-1

echo.
echo WARNING: This will delete all AWS resources created by the demo.
echo This includes:
echo - ECS Services and Tasks
echo - Application Load Balancer
echo - VPC and all networking components
echo - ECR repositories and images
echo - CloudWatch Log Groups
echo.
set /p CONFIRM="Are you sure you want to continue? (y/N): "
if /i not "%CONFIRM%"=="y" (
    echo Cleanup cancelled.
    exit /b 0
)

echo.
echo ========================================
echo Step 1: Deleting ECS Services Stack
echo ========================================

echo Deleting ECS services stack...
aws cloudformation delete-stack --stack-name %ENVIRONMENT%-ecommerce-services --region %AWS_REGION%

echo Waiting for services stack deletion...
aws cloudformation wait stack-delete-complete --stack-name %ENVIRONMENT%-ecommerce-services --region %AWS_REGION%

echo.
echo ========================================
echo Step 2: Deleting Infrastructure Stack
echo ========================================

echo Deleting infrastructure stack...
aws cloudformation delete-stack --stack-name %ENVIRONMENT%-ecommerce-infrastructure --region %AWS_REGION%

echo Waiting for infrastructure stack deletion...
aws cloudformation wait stack-delete-complete --stack-name %ENVIRONMENT%-ecommerce-infrastructure --region %AWS_REGION%

echo.
echo ========================================
echo Step 3: Deleting ECR Repositories
echo ========================================

echo Deleting ECR repositories...
aws ecr delete-repository --repository-name ecommerce-user-service --force --region %AWS_REGION% 2>nul || echo Repository not found
aws ecr delete-repository --repository-name ecommerce-product-service --force --region %AWS_REGION% 2>nul || echo Repository not found
aws ecr delete-repository --repository-name ecommerce-order-service --force --region %AWS_REGION% 2>nul || echo Repository not found

echo.
echo ========================================
echo Cleanup Complete!
echo ========================================
echo All AWS resources have been deleted.
echo.
pause
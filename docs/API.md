# Ecommerce Microservices API Documentation

## Overview

This document describes the REST API endpoints for the ecommerce microservices application.

## Base URL

```
http://<ALB_DNS>/api
```

## Authentication

Most endpoints require authentication using JWT tokens obtained from the login endpoint.

Include the token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

## User Service Endpoints

### POST /users/register
Register a new user.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "first_name": "John",
  "last_name": "Doe"
}
```

**Response:**
```json
{
  "message": "User registered successfully",
  "user_id": "uuid"
}
```

### POST /users/login
Authenticate a user and get JWT token.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "access_token": "jwt_token",
  "token_type": "bearer",
  "expires_in": 3600,
  "user_profile": {
    "user_id": "uuid",
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Doe"
  }
}
```

### GET /users/profile
Get current user profile (requires authentication).

**Response:**
```json
{
  "user_id": "uuid",
  "email": "user@example.com",
  "first_name": "John",
  "last_name": "Doe"
}
```

### PUT /users/profile
Update user profile (requires authentication).

**Request Body:**
```json
{
  "first_name": "John",
  "last_name": "Smith"
}
```

## Product Service Endpoints

### GET /products
Get list of products.

**Query Parameters:**
- `category` (optional): Filter by category
- `limit` (optional): Number of products to return (default: 20)
- `offset` (optional): Number of products to skip (default: 0)

**Response:**
```json
[
  {
    "id": "uuid",
    "name": "Product Name",
    "description": "Product description",
    "price": "29.99",
    "category": "Electronics",
    "stock_quantity": 10,
    "image_url": "https://...",
    "created_at": "2023-01-01T00:00:00Z",
    "updated_at": "2023-01-01T00:00:00Z"
  }
]
```

### GET /products/{product_id}
Get a specific product by ID.

**Response:**
```json
{
  "id": "uuid",
  "name": "Product Name",
  "description": "Product description",
  "price": "29.99",
  "category": "Electronics",
  "stock_quantity": 10,
  "image_url": "https://...",
  "created_at": "2023-01-01T00:00:00Z",
  "updated_at": "2023-01-01T00:00:00Z"
}
```

### POST /products
Create a new product.

**Request Body:**
```json
{
  "name": "Product Name",
  "description": "Product description",
  "price": "29.99",
  "category": "Electronics",
  "stock_quantity": 10,
  "image_url": "https://..."
}
```

### PUT /products/{product_id}
Update a product.

**Request Body:**
```json
{
  "name": "Updated Product Name",
  "price": "39.99",
  "stock_quantity": 15
}
```

### DELETE /products/{product_id}
Delete a product.

### POST /products/{product_id}/upload-image
Upload product image.

**Request:** Multipart form data with image file.

### GET /products/categories
Get all product categories.

**Response:**
```json
["Electronics", "Clothing", "Books", "Home & Garden"]
```

### PUT /products/{product_id}/stock
Update product stock quantity.

**Request Body:**
```json
{
  "quantity": 25
}
```

## Order Service Endpoints

### POST /orders
Create a new order (requires authentication).

**Request Body:**
```json
{
  "user_id": "uuid",
  "items": [
    {
      "product_id": "uuid",
      "quantity": 2
    }
  ],
  "shipping_address": "123 Main St, City, State 12345",
  "payment_method": "credit_card"
}
```

**Response:**
```json
{
  "id": "uuid",
  "user_id": "uuid",
  "total_amount": "59.98",
  "status": "confirmed",
  "payment_id": "uuid",
  "shipping_address": "123 Main St, City, State 12345",
  "items": [
    {
      "id": "uuid",
      "order_id": "uuid",
      "product_id": "uuid",
      "quantity": 2,
      "price": "29.99",
      "total": "59.98"
    }
  ],
  "created_at": "2023-01-01T00:00:00Z",
  "updated_at": "2023-01-01T00:00:00Z"
}
```

### GET /orders/{order_id}
Get order by ID (requires authentication).

### GET /orders/user/{user_id}
Get orders for a specific user (requires authentication).

**Query Parameters:**
- `limit` (optional): Number of orders to return (default: 20)
- `offset` (optional): Number of orders to skip (default: 0)

### PUT /orders/{order_id}/status
Update order status.

**Request Body:**
```json
{
  "status": "shipped"
}
```

**Valid statuses:** pending, confirmed, processing, shipped, delivered, cancelled, failed

### DELETE /orders/{order_id}
Cancel an order (requires authentication).

## Payment Service Endpoints

### POST /payments/process
Process a payment.

**Request Body:**
```json
{
  "order_id": "uuid",
  "amount": "59.98",
  "payment_method": "credit_card",
  "card_number": "4111111111111111",
  "card_expiry": "12/25",
  "card_cvv": "123",
  "billing_address": "123 Main St, City, State 12345"
}
```

**Response:**
```json
{
  "success": true,
  "payment_id": "uuid",
  "transaction_id": "uuid",
  "status": "completed",
  "message": "Payment processed successfully",
  "amount": "59.98",
  "timestamp": "2023-01-01T00:00:00Z"
}
```

### GET /payments/{payment_id}
Get payment details by ID.

### GET /payments/order/{order_id}
Get all payments for a specific order.

### POST /payments/{payment_id}/refund
Process payment refund.

**Request Body:**
```json
{
  "payment_id": "uuid",
  "amount": "59.98",
  "reason": "Customer request"
}
```

### POST /payments/validate-card
Validate credit card details.

**Request Body:**
```json
{
  "card_number": "4111111111111111",
  "card_expiry": "12/25",
  "card_cvv": "123"
}
```

### GET /payments/methods
Get available payment methods.

## Notification Service Endpoints

### POST /notifications/send
Send a notification.

**Request Body:**
```json
{
  "type": "order_confirmation",
  "user_id": "uuid",
  "order_id": "uuid",
  "total_amount": 59.98,
  "message": "Custom message (optional)"
}
```

**Notification Types:**
- `order_confirmation`
- `order_status_update`
- `order_cancelled`
- `payment_success`
- `payment_failed`
- `welcome`

### GET /notifications/{notification_id}
Get notification by ID.

### GET /notifications/user/{user_id}
Get notifications for a specific user.

### POST /notifications/bulk-send
Send multiple notifications.

### DELETE /notifications/{notification_id}
Delete a notification.

## Health Check Endpoints

All services provide health check endpoints:

- GET /health

**Response:**
```json
{
  "status": "healthy",
  "service": "service-name"
}
```

## Error Responses

All endpoints return consistent error responses:

```json
{
  "detail": "Error message description"
}
```

**Common HTTP Status Codes:**
- 200: Success
- 201: Created
- 400: Bad Request
- 401: Unauthorized
- 403: Forbidden
- 404: Not Found
- 500: Internal Server Error

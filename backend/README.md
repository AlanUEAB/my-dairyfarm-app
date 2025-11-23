# DairyFarm - Backend

This is the backend API for DairyFarm, built with Node.js, Express, and MongoDB. It supports role-based access for managers and farmers across multiple dairy shops, including milk recording, payment approvals, and notifications.

## Features
- User authentication with JWT
- Role-based access (Manager and Farmer)
- Shop-specific data management
- Milk recording per session (morning/afternoon/evening)
- Payment approvals via cash, MPESA, or bank
- Suggestions and complaints from farmers to managers
- Secure data storage with encryption

## Installation
1. Clone the repository.
2. Run `npm install` to install dependencies (e.g., express, mongoose, bcryptjs, jsonwebtoken).
3. Set up environment variables in `.env` (see below).
4. Run `npm start` to start the server on port 5000.

## API Endpoints
- POST /api/auth/login - User login
- POST /api/farmers/register - Register farmer (manager only)
- POST /api/milk/record - Record milk data (manager only)
- GET /api/milk - Get farmer's milk records
- POST /api/payments/approve - Approve payment (manager only)
- GET /api/payments - Get farmer's payments
- POST /api/notifications/suggest - Submit suggestion (farmer only)
- GET /api/notifications - Get suggestions (manager only)

## Deployment
Deploy to Heroku: Push code to GitHub, connect to Heroku, and set environment variables in Heroku dashboard. Use MongoDB Atlas for database.

## Security
- Data encrypted in transit (HTTPS) and at rest.
- Role-based access controls restrict actions by user role and shop.
- Use strong JWT secrets and hashed passwords.

## Contributing
Follow standard Git practices. Run tests with `npm test`.
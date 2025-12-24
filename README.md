# Ophem

Ophem is an AI-powered fitness tracking app that generates personalized diet and exercise programs, analyzes meal photos, and provides weekly weight projections and coaching chat.

## Repo Structure

- `backend/`: AWS Lambda + API Gateway (Serverless Framework)
- `mobile-app/`: React Native + Expo client
- `database/`: PostgreSQL migrations
- `PROJECT_PLAN.md`: Product and technical plan

## Tech Stack

- Mobile: React Native, Expo, React Navigation, React Native Paper
- Backend: Node.js (AWS Lambda), API Gateway, Serverless Framework
- Database: PostgreSQL (RDS)
- AI: Google Gemini (via `@google/generative-ai`)
- Payments: RevenueCat (webhook handler)

## Local Setup

### Prerequisites

- Node.js 20+
- npm
- AWS CLI configured (if deploying)
- PostgreSQL client (psql) for migrations

### Backend

1) Install deps:
```bash
cd backend
npm install
```

2) Create `backend/.env`:
```
DB_HOST=...
DB_NAME=...
DB_USER=...
DB_PASSWORD=...
JWT_SECRET=...
GEMINI_API_KEY=...
REVENUECAT_WEBHOOK_SECRET=...
```

3) Run locally:
```bash
npm run local
```

### Mobile App

1) Install deps:
```bash
cd mobile-app
npm install
```

2) Create `mobile-app/.env`:
```
EXPO_PUBLIC_API_URL=https://6mq9m6raoe.execute-api.us-east-1.amazonaws.com/staging
EXPO_PUBLIC_REVENUECAT_API_KEY=your_revenuecat_public_sdk_key
```

3) Start Expo:
```bash
npm run start
```

## Database Migrations

- New DB: run `database/migrations/001_initial_schema.sql`.
- Existing DB alignment: run `database/migrations/002_align_schema.sql`.

Example:
```bash
psql -h <host> -U <user> -d <db> -f database/migrations/002_align_schema.sql
```

## Deploy (staging)

```bash
cd backend
serverless deploy --stage staging --aws-profile <profile>
```

## Notes

- API Gateway limits Lambda timeouts to 30s for HTTP endpoints.
- `updateUsage` and `getUsage` are intentionally outside the VPC so they can reach DynamoDB without a NAT/VPC endpoint.
- RevenueCat webhook signature is enforced when `REVENUECAT_WEBHOOK_SECRET` is set.
- Smoke tests create temporary users (e.g., `ophem-smoke-<timestamp>@example.com`); delete them from `users` if needed.

# Nurvo

Nurvo is an AI-powered nutrition tracking app that analyzes meal photos, provides personalized daily targets, weekly weight projections, and restaurant recommendations through "Foody Finds".

<p align="center">
  <img src="assets/nurvo-preview.jpg" width="720" alt="Nurvo’s onboarding screen in dark mode and a light-mode dashboard showing weekly progress, daily nutrition targets, and water intake">
  <br>
  <em>Onboarding and dashboard rendered with React Native Web using sample data.</em>
</p>

## Features

- **Photo-based Meal Logging**: Snap a photo, get instant nutritional analysis via Gemini AI
- **Personalized Targets**: Daily calorie and macro targets based on your goals
- **Weekly Projections**: See projected weight change without daily weigh-ins
- **Foody Finds (Pro)**: AI-powered restaurant recommendations with menu guidance
- **Weekly Recap (Pro)**: AI-generated summary with best/toughest meals and rating
- **Streaks & Leaderboards**: Stay motivated with friends

## Repo Structure

- `backend/`: AWS Lambda + API Gateway (Serverless Framework)
- `mobile-app/`: React Native + Expo client
- `database/`: PostgreSQL migrations

## Tech Stack

- **Mobile**: React Native, Expo, React Navigation, React Native Paper, Reanimated
- **Backend**: Node.js (AWS Lambda), API Gateway, Serverless Framework
- **Database**: PostgreSQL (RDS), DynamoDB (caching, rate limits)
- **AI**: Google Gemini via Vertex AI
- **Payments**: RevenueCat

## Local Setup

### Prerequisites

- Node.js 20+
- npm
- AWS CLI configured (if deploying)
- PostgreSQL client (psql) for migrations

### Backend

```bash
cd backend
npm install
```

Create `backend/.env`:
```
DB_HOST=...
DB_NAME=...
DB_USER=...
DB_PASSWORD=...
JWT_SECRET=...
GOOGLE_CLOUD_PROJECT=...
GOOGLE_APPLICATION_CREDENTIALS_JSON=...
GOOGLE_PLACES_API_KEY=...
GEMINI_API_KEY=...
SES_FROM_EMAIL=...
SUPPORT_TO_EMAIL=...
REVENUECAT_WEBHOOK_SECRET=...
```

Use an SES-verified sender for `SES_FROM_EMAIL` and your feedback mailbox for `SUPPORT_TO_EMAIL`.
Provide both values in the deployment environment as well.

Run locally:
```bash
npm run local
```

### Mobile App

```bash
cd mobile-app
npm install
```

Create `mobile-app/.env`:
```
EXPO_PUBLIC_API_URL=https://your-api-gateway-url/staging
EXPO_PUBLIC_REVENUECAT_API_KEY=your_revenuecat_public_sdk_key
```

Set `EXPO_PUBLIC_API_URL` for each development and build environment. The app
requires an explicit API endpoint. Values prefixed with `EXPO_PUBLIC_` are bundled
with the client, so keep server credentials in the backend.

When using an existing EAS project, set `EAS_PROJECT_ID` and `EXPO_OWNER` in
`mobile-app/.env` and in the environment that resolves the Expo config for builds.
Use the existing project ID and account name to retain the current project link.
Local Expo development can omit both settings.

Start Expo:
```bash
npm run start
```

## Database Migrations

Run migrations in order from `database/migrations/`.

## Deploy

```bash
cd backend
npx serverless deploy --stage staging --aws-profile your-profile
```

## Rate Limits

| Tier | Photos | Foody Finds |
|------|--------|-------------|
| Free | 4/day  | 0/month     |
| Pro  | 10/day | 28/month    |

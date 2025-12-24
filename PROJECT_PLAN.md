# Ophem - AI-Powered Fitness Tracking App

**Project Name:** Ophem
**Platform:** iOS
**Last Updated:** 2025-12-21

---

## Executive Summary

An AI-powered iOS fitness app that provides empirical weight loss/gain projections through personalized diet and exercise programs. Users **never need to weigh themselves** - the app serves as their weight tracking metric through AI-calculated projections based on meal adherence and metabolic learning. Users track meals via photo uploads and chat with AI to optimize their programs. The app uses cutting-edge Gemini models to deliver accurate nutritional analysis and intelligent program recommendations.

**Core Value Proposition:** The most accurate weekly weight projection system that eliminates the need for daily weigh-ins. Track your food, and the AI tells you exactly how much you'll lose/gain each week.

**Key Differentiator:** Self-learning algorithm that adapts to each user's unique metabolism over time, becoming more accurate with every meal logged.

---

## Tech Stack

### Frontend
- **Framework:** React Native + Expo
- **Language:** TypeScript
- **UI Library:** React Native Paper
- **State Management:** React Context API + Zustand
- **Navigation:** React Navigation
- **Camera:** Expo Camera

### Backend
- **API:** AWS Lambda + API Gateway (Serverless)
- **Runtime:** Node.js 20.x
- **Database:** Amazon RDS (PostgreSQL 15)
- **Authentication:** Custom JWT (Phase 1), Cognito optional later
- **File Storage:** Amazon S3
- **Rate Limiting:** Amazon DynamoDB

### AI Integration
- **Free Tier:** Gemini 2.5 Flash-Lite ($0.10/1M input, $0.40/1M output)
- **Pro Tier:** Gemini 3.0 Flash ($0.50/1M input, $3.00/1M output)

### Payments
- **Phase 1:** RevenueCat + Apple In-App Purchase (IAP)
- **Phase 2:** Stripe (web subscriptions)

---

## Rate Limits

| Feature | Free Tier | Pro Tier |
|---------|-----------|----------|
| **Trial Duration** | 7 days | N/A (monthly sub) |
| **Program Creation** | 1 program | Unlimited |
| **Food Photos** | 5 per week | 5 per day (150/month) |
| **AI Chat** | 10 per day | 100 per day |
| **Program Tweaks** | 1 major tweak | Unlimited |

---

## Intensity Levels

- **Low:** 0.5 lb/week (0.23 kg/week)
- **Medium:** 1.0 lb/week (0.45 kg/week)
- **High:** 1.5-2.0 lb/week (0.68-0.9 kg/week)

---

## MVP Features (Phases 1-5)

1. User authentication (AWS Cognito)
2. Onboarding with medical info collection
3. AI program creation (detailed meal plans)
4. Program upload (image/document/text with OCR)
5. Food photo tracking with AI analysis
6. Weekly weight projections (self-learning)
7. AI chat for program tweaks
8. In-app payments (RevenueCat + Apple IAP)

**Deferred Features:**
- Restaurant search (post-MVP)
- Apple Health integration (optional)
- Push notifications (post-MVP)
- Progress photos (post-MVP)

---

## TODO (Later)

- Add `/chat/message` smoke test (Gemini usage).
- Add Foody Finds (Google Maps nearby search) that recommends restaurants and portioned orders based on the user's program.
- Configure `REVENUECAT_WEBHOOK_SECRET` in backend env and redeploy.
- Secure RevenueCat webhooks with an Authorization header check.
- Set up an EAS development build for RevenueCat (Expo Go uses mocks only).
- If using RevenueCat REST API, create a v2 key with minimal scopes (backend-only).
- Enforce program create/tweak limits in orchestrator handlers.
- Align `/user/usage` with the rate-limiter counters (Dynamo) instead of DB counts.
- Validate `startDate`/`endDate` in `/food/meals` to avoid invalid date errors.
- Remove or lock down legacy handlers that accept `test-user` to avoid accidental exposure.
- Make the mobile API base URL configurable via env for non-staging builds.
- Align `/auth/logout` client calls with a backend route (or remove the call).

---

See full project plan for detailed implementation phases.

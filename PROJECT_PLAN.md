# Ophem - AI-Powered Fitness Tracking App

**Project Name:** Ophem
**Platform:** iOS
**Last Updated:** 2025-12-24

---

## Executive Summary

Ophem is an AI-powered iOS fitness app that builds personalized nutrition programs from onboarding data and adapts them as you log meals. Users track food by photo, chat with an AI coach, and see weekly weight projections without daily weigh-ins. The system learns individual metabolism over time to improve accuracy. Pro also unlocks Foody Finds—ranked nearby restaurant recommendations with menu/portion guidance tailored to the user’s plan.

**Core Value Proposition:** The most accurate weekly weight projection system that eliminates the need for daily weigh-ins. Track your food, and the AI tells you exactly how much you'll lose/gain each week.

**Key Differentiator:** Self-learning algorithm that adapts to each user's unique metabolism over time, becoming more accurate with every meal logged.

---

## Tech Stack

### Frontend
- **Framework:** React Native + Expo
- **Language:** TypeScript
- **UI Library:** React Native Paper
- **State Management:** React Context API (Zustand installed for future use)
- **Navigation:** React Navigation
- **Camera:** Expo Image Picker (camera + gallery)

### Backend
- **API:** AWS Lambda + API Gateway (Serverless)
- **Runtime:** Node.js 20.x
- **Database:** Amazon RDS (PostgreSQL 15)
- **Authentication:** Custom JWT (current), Cognito optional later
- **File Storage:** Amazon S3
- **Rate Limiting:** Amazon DynamoDB

### AI Integration
- **Free Tier:** Gemini 2.5 Flash-Lite ($0.10/1M input, $0.40/1M output)
- **Pro Tier:** Gemini 3 Flash (preview) ($0.50/1M input, $3.00/1M output)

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
| **AI Chat** | 10 per day | 50 per day |
| **Program Tweaks** | 1 major tweak | Unlimited |
| **Foody Finds** | Disabled | 15 per month |

---

## Intensity Levels

- **Low:** 0.5 lb/week (0.23 kg/week)
- **Medium:** 1.0 lb/week (0.45 kg/week)
- **High:** 1.5-2.0 lb/week (0.68-0.9 kg/week)

---

## Current Implementation (Shipped)

1. Email/password auth with JWT, session storage, login/signup/logout
2. Onboarding flow: welcome, goal, intensity, personal info, medical conditions, allergies/dislikes, dietary preference
3. Maintain goal skips intensity and sets default intensity/target change
4. Program generation and review (Gemini)
5. Program upload flow (image/document/text)
6. Food photo capture/gallery + analysis + meal logging
7. Dashboard with daily summaries and projected weight changes
8. AI chat with history + usage tracking
9. Profile management (personal info, allergies/dislikes, medical conditions, view program)
10. RevenueCat subscription status + verify purchase + webhook handler

---

## Full Implementation (Planned)

1. Foody Finds: Google Places search + ranked restaurant recommendations (Pro-only)
2. Menu/dish recommendations with portion guidance (LLM-assisted)
3. Enforce rate limits in orchestrators and align usage with DynamoDB counters
4. Secure RevenueCat webhooks (Authorization header) and minimal-scope keys
5. Harden legacy/test-user routes and date validation for meals endpoints
6. Make API base URL configurable for non-staging builds
7. Push notifications, Apple Health integration, and progress photos
8. Expanded analytics and error tracking (Sentry)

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

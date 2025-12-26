# Ophem - AI-Powered Fitness Tracking App

**Project Name:** Ophem
**Platform:** iOS
**Last Updated:** 2025-12-26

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
- **Camera:** Expo Camera + Expo Image Picker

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

## Current Implementation (In App)

1. Launch screen brand gate with animated loader and minimum display time during auth check
2. Email/password auth with JWT, SecureStore session storage, login/signup/logout
3. Onboarding flow (6 steps) with step indicator, goal + intensity (lbs/week), personal info with unit toggles, medical conditions, allergies/dislikes, dietary preference, and program option
4. Maintain goal skips intensity and sets default intensity/target change
5. Program creation flow (Gemini) with generation status and program review
6. Program upload flow UI (camera/gallery/text) with processing state (analysis backend TBD)
7. Food logging: live camera, preview with retake/analyze, AI analysis, confirmation, S3 upload + meal save, usage tracking
8. Dashboard: projected weekly change hero, daily targets, consistency strip, AI tip (locked until day 1), upgrade card, gear shortcut to Profile
9. Profile hub: My Program, Weight History, Meal Log, Personal Info, Allergies/Preferences, Medical Conditions, Appearance toggle, legal/support screens
10. AI chat with history + usage tracking
11. RevenueCat subscription status + webhook handler
12. Foody Finds placeholder screen (Pro feature entry point)

---

## Full Implementation (Planned)

1. Foody Finds map entry screen (live map + search CTA) and results screen with macro snapshot + filters
2. Google Places/Maps integration for nearby restaurant discovery (Pro-only)
3. Ranked menu recommendations with portion guidance (LLM-assisted)
4. Program upload OCR/analysis pipeline (Gemini)
5. Enforce rate limits in orchestrators and align usage with DynamoDB counters
6. Secure RevenueCat webhooks (Authorization header) and minimal-scope keys
7. Harden legacy/test-user routes and date validation for meals endpoints
8. Make API base URL configurable for non-staging builds
9. Push notifications, Apple Health integration, and progress photos
10. Expanded analytics and error tracking (Sentry)

---

## TODO (Later)

- Add Foody Finds map screen (location permissions + search CTA) and results pipeline.
- Add `/chat/message` smoke test (Gemini usage).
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

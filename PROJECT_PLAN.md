# Ophem - AI-Powered Fitness Tracking App

**Project Name:** Ophem
**Platform:** iOS
**Last Updated:** 2025-12-27

---

## Executive Summary

Ophem is an AI-powered iOS nutrition app that turns onboarding data into hidden daily + meal targets. Users log meals by photo, compare against targets, and see projected weekly change and trends without daily weigh-ins. Pro unlocks Foody Finds—ranked nearby restaurant recommendations with menu guidance—and an AI weekly recap that summarizes the week.

**Core Value Proposition:** A weekly weight projection system that doesn’t require daily weigh-ins. Log meals, and Ophem projects the week and shows how to stay on pace.

**Key Differentiator:** Time-aware projection logic that uses meal timing + targets to keep projections stable, even on partial-log days.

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
| **Food Photos** | 5 per week | 5 per day (150/month) |
| **AI Chat** | 10 per day | 50 per day |
| **Foody Finds** | Disabled | 15 per month |
| **Weekly Recap (AI)** | Disabled | 1 per week |

---

## Intensity Levels

- **Low:** 0.5 lb/week (0.23 kg/week)
- **Medium:** 1.0 lb/week (0.45 kg/week)
- **High:** 1.5-2.0 lb/week (0.68-0.9 kg/week)

---

## Current Implementation (In App)

1. Launch screen brand gate with animated loader and minimum display time during auth check
2. Email/username auth with JWT, SecureStore session storage, login/signup/logout
3. Onboarding flow (5 steps) with step indicator, goal + intensity (lbs/week), personal info with unit toggles, medical conditions, allergies/dislikes, dietary preference
4. Hidden daily + meal targets computed from onboarding and stored on profile
5. Food logging: live camera, preview with retake/analyze, AI analysis, confirmation, S3 upload + meal save, usage tracking
6. Dashboard: projected weekly change hero, daily targets, consistency strip, trends card, weekly recap card, Up Next meal targets (expandable)
7. Trends tab: weekly pace, daily breakdown, Pro “next step” message
8. Weekly recap screen (Pro): AI summary with best/worst meal highlights
9. Profile hub: Meal Log (last 5), Personal Info, Allergies/Preferences, Medical Conditions, Appearance toggle, legal/support screens
10. AI chat with history + usage tracking
11. RevenueCat subscription status + webhook handler
12. Foody Finds map + results + top-match menu recommendations (Pro)

---

## Full Implementation (Planned)

1. Add daily AI “next step” for Pro with once-per-day caching (optional upgrade from the current rule-based text)
2. Meal photo gallery grouped by day with 7-day retention + best/worst meal links in weekly recap
3. Add usage view in Profile (rate limits + usage counters)
4. Cache Foody Finds photos + menu recommendations (server-side TTL + client cache)
5. Combine rate-limit check + increment in a single helper to reduce latency
6. Add a daily summary table for meals to speed dashboard/trends reads
7. Secure RevenueCat webhooks (Authorization header) and minimal-scope keys
8. Make API base URL configurable for non-staging builds
9. Push notifications, Apple Health integration, and progress photos
10. Expanded analytics and error tracking (Sentry)

---

## TODO (Later)

- Add `/chat/message` smoke test (Gemini usage).
- Configure `REVENUECAT_WEBHOOK_SECRET` in backend env and redeploy.
- Secure RevenueCat webhooks with an Authorization header check.
- Set up an EAS development build for RevenueCat (Expo Go uses mocks only).
- If using RevenueCat REST API, create a v2 key with minimal scopes (backend-only).
- Add profile usage view (limits + usage counters).
- Add daily AI “next step” for Pro with once-per-day caching (optional).
- Add meal photo gallery grouped by day with 7-day retention.
- Cache Foody Finds photos + menu recommendations (server-side TTL + client cache).
- Combine rate-limit check + increment into a single helper call.
- Add a daily summary table for meals to speed dashboard/trends reads.
- Align `/user/usage` with the rate-limiter counters (Dynamo) instead of DB counts.
- Validate `startDate`/`endDate` in `/food/meals` to avoid invalid date errors.
- Remove or lock down legacy handlers that accept `test-user` to avoid accidental exposure.
- Make the mobile API base URL configurable via env for non-staging builds.
- Align `/auth/logout` client calls with a backend route (or remove the call).

---

See full project plan for detailed implementation phases.

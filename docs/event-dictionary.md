# Sability Event Dictionary

All product analytics events flow through `track(eventName, props)` in [telemetry.ts](../src/lib/telemetry.ts).

## Naming Convention
- Use `snake_case`, **noun then verb**: e.g. `onboarding_step_viewed`, `quiz_completed`, `ad_clicked`.
- No spaces, uppercase letters, or punctuation.

## Auto-Attached Context
Attached automatically on every event:
- `app_version`: current app build version (`1.0.0`)
- `platform`: `web` | `pwa` | `android` | `ios`
- `theme`: `light` | `dark`
- `anonymous_id`: persisted random device UUID (linked to `user_id` server-side once signed in)
- `occurred_at`: ISO-8601 client timestamp

## Privacy Rules
- Never send names, emails, phone numbers, passwords, or typed answers in event properties.
- Forbidden keys are stripped both client-side and server-side (`POST /api/telemetry`).
- Users can opt out anytime under **Settings -> Help improve Sability**.

## Events

| Event | Owner | Trigger | Properties |
| --- | --- | --- | --- |
| `onboarding_step_viewed` | Onboarding | User views a step in `/onboarding` | `step` (`1`, `2`, `3`) |
| `onboarding_completed` | Onboarding | User finishes onboarding and enters the app | `study_track`, `has_school`, `has_referral` |
| `ad_clicked` | Monetization | User taps CTA on the study ad slot | `sponsor_type` (`direct` \| `house`), `sponsor_id` (optional) |
| `notification_opened` | Retention | User taps an item in the Notification Center | `type` (e.g. `streak`, `exam`, `announcement`) |
| `streak_continued` | Retention | First question answered on a new day (lights or extends streak) | `streak_count`, `is_milestone` |
| `streak_shared` | Growth | User shares or downloads a streak milestone card | `streak_count`, `tier`, `method` |
| `quiz_completed` | Core Study | Reserved for quiz completion summary | `mode`, `course_code`, `score_pct`, `question_count` |
| `premium_viewed` | Monetization | Reserved for Pro paywall view | `source` |
| `result_shared` | Growth | Reserved for share result export | `course_code`, `mode` |

## AI Health Table (`public.ai_health_logs`)
Logged server-side via `logAiHealth()` from [aiHealth.ts](../src/lib/aiHealth.ts):
- `endpoint`: `/api/explain`, `/api/study/overview`
- `provider`: `groq`, `gemini`, `fallback`, `none`
- `status`: `ok`, `fallback`, `error`
- `latency_ms`: request duration in milliseconds
- `fallback_used`: boolean
- `error_code`: optional short code

## Optional PostHog Drop-In
To mirror events to PostHog without changing any screen code, set:
- `NEXT_PUBLIC_POSTHOG_KEY`
- `NEXT_PUBLIC_POSTHOG_HOST` (defaults to `https://us.i.posthog.com`)

# API Integration (`shoply`)

All HTTP calls go through `src/services/api.ts`.

## Base URL Resolution

```ts
const DEFAULT_BASE_URL = 'https://shoply-api-7wre.onrender.com/api';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.trim() || DEFAULT_BASE_URL;
```

- Release and dev builds never silently fall back to `localhost` or `10.0.2.2`.
- To target a local backend, set `EXPO_PUBLIC_API_URL` in `.env` and restart Metro with `npx expo start -c`.

## `apiFetch` Behavior

- **Timeout:** 60 seconds (`timeoutMs = 60000`) via `AbortController` to tolerate Render free-tier cold starts.
- **Headers:** Adds `Content-Type: application/json` only when a request `body` is present (avoids unnecessary CORS preflights on `GET` requests). Attaches `Authorization: Bearer <token>` when a JWT is provided.
- **Errors:** Throws typed `ApiError(message, status)`:
  - `408` — Request timed out / server waking up.
  - `0` — Network unreachable (check internet connection).
  - `401` (with token) — Triggers `unauthorizedHandler` registered in `src/app/_layout.tsx`, logs out, alerts `"Session Expired"`, and redirects to `/auth`.
- **Warmup ping:** `src/app/_layout.tsx` sends a fire-and-forget `GET /api/health` on startup to wake Render early.

## JWT Startup Check

`src/app/_layout.tsx` decodes the stored JWT payload's `exp` claim on startup and clears expired tokens before showing authenticated screens.

## Live Order Tracking & Status Polling

`src/app/order/[id].tsx`:
- Polls **both** `GET /api/orders/:id` and `GET /api/orders/:id/tracking` every **15 seconds** using `Promise.allSettled` while the order is neither `Delivered` nor `Cancelled`.
- Pauses polling when the app moves to the background (`AppState`) and cancels in-flight requests with `AbortController`.
- Updates the Zustand order store via `prependOrder()` so status badges, progress bar, and the 4-step timeline stay in sync with rider/admin actions.
- Renders the 4-digit delivery PIN inside `src/components/order/LiveRiderTrackingCard.tsx` while the rider assignment is active.

## Shared Input Validation

`src/utils/validation.ts` provides reusable validators/sanitizers used in `auth.tsx`, `settings.tsx`, `addresses.tsx`, and `forgot-password.tsx`:

- `isValidEmail(value)`
- `isValidNigerianPhone(value)`
- `isValidEmailOrNigerianPhone(value)`
- `sanitizePhoneInput(value)`
- `sanitizeOtpInput(value)` / `isValidOtp(value)`

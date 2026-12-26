# Setup & Operations Runbook (`shoply`)

## Local Development

```bash
npm ci
npx expo start
```

### Physical Android Device (USB / Expo Go)
```bash
adb reverse tcp:8081 tcp:8081
adb shell am start -a android.intent.action.VIEW -d "exp://localhost:8081"
```

### Optional Environment Variables (`.env`)
```env
EXPO_PUBLIC_API_URL=https://shoply-api-7wre.onrender.com/api
EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN=pk.<YOUR_MAPBOX_PUBLIC_TOKEN>
```
> Restart Metro with `npx expo start -c` whenever you change `.env`.

## Checks Before Pushing

```bash
npx tsc --noEmit   # TypeScript typecheck
npx expo lint      # ESLint
```

## EAS Builds & Profiles (`eas.json`)

| Profile | Channel | Notes |
| --- | --- | --- |
| `development` | `development` | Dev client build; points to Render API |
| `preview` | `preview` | Internal release APK (`android.buildType: "apk"`); points to Render API |
| `production` | `production` | Store release with `autoIncrement: true`; points to Render API |

```bash
# Build a new preview APK
npx eas-cli@latest build --profile preview --platform android
```

## Pushing Over-the-Air (OTA) Updates

For **JS/TS-only changes** (no new native modules or `app.json` native config changes), ship directly to existing APKs without rebuilding:

```bash
# Preview APK
npx eas-cli@latest update --branch preview --environment preview --message "Short description"

# Production build
npx eas-cli@latest update --branch production --environment production --message "Short description"
```

To apply an OTA update on a device: force-close and reopen the app **twice** (first launch downloads the bundle in the background; second launch runs it).

## Rotating an Expo Access Token (`EXPO_TOKEN`)

1. Go to https://expo.dev/settings/access-tokens
2. Revoke the old token.
3. Generate a new token and save it securely in your CI/secret manager (never commit tokens to git or paste them in public logs).

## Troubleshooting

| Symptom | Likely Cause | Fix |
| --- | --- | --- |
| `Unable to reach Shoply server` | Old APK built before `DEFAULT_BASE_URL` change, or no internet | Update via `eas update --branch preview`, check connectivity, reopen app twice |
| First request takes 30–60s | Render free-tier cold start | Expected; client timeout is 60s and `/api/health` warms up on app start |
| CORS error on Expo Web | Dev server running on an unlisted port/origin | Add that origin to `ALLOWED_ORIGINS` in `shoply-api` |
| Order status stays stale | Running an older OTA bundle | Pull latest update (`order/[id].tsx` polls both `/orders/:id` and `/tracking` every 15s) |
| `401 Session Expired` | JWT expired or invalidated | Sign in again; app automatically redirects to `/auth` |

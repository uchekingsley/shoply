# Shoply Documentation

Welcome to the documentation for **Shoply** — the customer mobile app (React Native / Expo Router) in the Shoply e-commerce ecosystem.

## Contents

| Document | Purpose |
| --- | --- |
| [ECOSYSTEM.md](./ECOSYSTEM.md) | How `shoply`, `shoply-rider`, `shoply-admin`, and `shoply-api` connect, order lifecycle, and 4-digit PIN handover flow |
| [API_INTEGRATION.md](./API_INTEGRATION.md) | How `src/services/api.ts` communicates with `shoply-api`, auth/JWT handling, validation rules, and live order polling |
| [SETUP_AND_RUNBOOK.md](./SETUP_AND_RUNBOOK.md) | Local development, `.env` overrides, EAS builds, OTA updates (`eas update`), token rotation, and troubleshooting |

## Related Repositories

- **Backend API (Flask / PostgreSQL):** [uchekingsley/shoply-api](https://github.com/uchekingsley/shoply-api) — Live: `https://shoply-api-7wre.onrender.com/api`
- **Customer App (Expo / React Native):** [uchekingsley/shoply](https://github.com/uchekingsley/shoply) *(this repo)*
- **Rider App (Expo / React Native):** [uchekingsley/shoply-rider](https://github.com/uchekingsley/shoply-rider)
- **Admin Dashboard (React / Vite):** [uchekingsley/shoply-admin](https://github.com/uchekingsley/shoply-admin) — Live: `https://uchekingsley.github.io/shoply-admin/`

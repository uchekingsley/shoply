# Shoply — Nigerian E-Commerce Mobile App

A React Native (Expo Router) mobile e-commerce application built for Nigeria with transparent **Nigerian Naira (`₦` NGN)** pricing, **Obsidian (`#141414`) & Fresh Lime (`#94C83D`)** design system, guest browsing, Paystack checkout, and live order tracking.

---

## ✨ Features

- **Onboarding & Auth Flow**
  - **Swipeable 3-Slide Onboarding (`src/app/onboarding.tsx`):** Custom `react-native-svg` vector illustrations, proportional circular progress ring, Skip, Back navigation, and a final Auth & Guest Gate (**Create Account**, **Sign In**, **Continue as Guest**).
  - **Dedicated Auth Screen (`src/app/auth.tsx`):** Full-screen Sign In / Create Account flow with **First Name**, **Last Name**, **Email**, **Nigerian Phone Number (`+234`)**, password visibility toggle, and guest cart merge.
  - **Forgot Password (`src/app/forgot-password.tsx`):** 3-step OTP reset flow (`Request Code` → `Verify 6-Digit Code` → `Set New Password`).
- **Shopping & Discovery**
  - **Home (`src/app/(tabs)/index.tsx`):** Top-left Avatar placeholder, Notification Bell, Location Selector, Search Bar, Promo Carousel, Category Grid, Flash Deals, Recently Viewed, and Recommendations.
  - **Search & Filter (`src/app/(tabs)/search.tsx`):** Live product search and category filtering.
  - **Product Details (`src/app/product/[id].tsx`) & Reviews (`src/app/product/[id]/reviews.tsx`):** Variant selection, Jumia-style similar products, and verified customer reviews.
  - **Wishlist (`src/app/(tabs)/wishlist.tsx`):** Save favorite items synced with the backend when signed in.
- **Cart, Checkout & Orders**
  - **Cart (`src/app/(tabs)/cart.tsx`):** Quantity controls synced to `/api/cart/<id>`, promo code validation (`SHOPLY10`, `NAIJA5000`, `FREESHIP`), and empty-state CTA.
  - **Checkout (`src/app/checkout.tsx`):** Supports **Paystack Card / USSD**, **Instant Bank Transfer**, and **Cash on Delivery (COD)**, with server-to-server verification and clean handling for cancelled sessions or pending bank transfers.
  - **Orders & Tracking (`src/app/orders.tsx`, `src/app/order/[id].tsx`):** 4-step delivery timeline, itemized receipt, **Cancel Order** for `Processing` orders, and **Live Rider Tracking** (`src/components/order/LiveRiderTrackingCard.tsx`) polling `GET /api/orders/<id>/tracking` every 15s with a 4-digit **Delivery PIN**, rider contact button, and live Mapbox Static pin / GPS fallback.
- **Account & Support**
  - **Profile (`src/app/(tabs)/profile.tsx`) & Account Settings (`src/app/settings.tsx`):** Edit First Name, Last Name, Email, and Nigerian Phone via `PATCH /api/auth/me`.
  - **Delivery Addresses (`src/app/addresses.tsx`):** Manage Nigerian delivery addresses with State & City/LGA.
  - **Notifications (`src/app/notifications.tsx`) & Customer Support (`src/app/support.tsx`):** Order alerts, WhatsApp/Email care, and expandable FAQs.

---

## 🛠 Tech Stack

- **Framework:** React Native `0.86`, Expo `~57.0`, Expo Router
- **Language:** TypeScript (`~6.0`)
- **State Management:** Zustand (`^5.1`) with persistent storage (`AsyncStorage` / `MMKV`)
- **UI & Graphics:** `@expo/vector-icons`, `react-native-svg`, `react-native-safe-area-context`, `@shopify/flash-list`
- **Backend API:** [Shoply API](https://github.com/uchekingsley/shoply-api) hosted on Render (`https://shoply-api-7wre.onrender.com/api`)

---

## 📁 Project Structure

```text
Shoply/
├── src/
│   ├── app/
│   │   ├── (tabs)/
│   │   │   ├── index.tsx          # Home screen
│   │   │   ├── search.tsx         # Search & category filter
│   │   │   ├── cart.tsx           # Shopping cart & promo codes
│   │   │   ├── wishlist.tsx       # Saved items
│   │   │   └── profile.tsx        # My Account & menu
│   │   ├── product/[id]/
│   │   │   └── reviews.tsx        # Verified product reviews
│   │   ├── product/[id].tsx       # Product detail page
│   │   ├── order/[id].tsx         # Order tracking & cancellation
│   │   ├── auth.tsx               # Dedicated Sign In / Create Account
│   │   ├── onboarding.tsx         # 3-slide swipeable onboarding
│   │   ├── forgot-password.tsx    # 3-step OTP password reset
│   │   ├── checkout.tsx           # Paystack & COD checkout
│   │   ├── settings.tsx           # Account Settings
│   │   ├── addresses.tsx          # Nigerian delivery addresses
│   │   ├── orders.tsx             # Order history
│   │   ├── notifications.tsx      # Notifications center
│   │   └── support.tsx            # Help & FAQs
│   ├── components/                # Reusable UI, Home, Cart, Product, Order (`LiveRiderTrackingCard`) components
│   ├── constants/theme.ts         # Obsidian & Fresh Lime tokens + formatNaira()
│   ├── services/api.ts            # Typed REST API client
│   ├── store/                     # Zustand stores (auth, cart, catalog, orders, wishlist)
│   └── types/index.ts             # Domain TypeScript interfaces
└── package.json
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Expo Go on Android/iOS (or Android Studio Emulator)

### Installation & Run

```powershell
cd Shoply
npm install
npx expo start
```

#### Launching on a USB-Connected Android Device (Expo Go)
```powershell
adb reverse tcp:8081 tcp:8081
adb shell am start -a android.intent.action.VIEW -d "exp://localhost:8081"
```

### Environment Configuration
By default, `src/services/api.ts` points to the live Render backend (`https://shoply-api-7wre.onrender.com/api`). To point to a local Flask server instead, create `Shoply/.env`:

```env
EXPO_PUBLIC_API_URL=http://<YOUR_LOCAL_IP>:5000/api
EXPO_PUBLIC_MAPBOX_TOKEN=pk.<YOUR_MAPBOX_PUBLIC_TOKEN> # Optional: enables Mapbox static rider pin on Order Tracking
```

### Type Check
```powershell
npx tsc --noEmit
```


## Shoply Ecosystem
- **Customer App (React Native / Expo):** [uchekingsley/shoply](https://github.com/uchekingsley/shoply)
- **Rider App (React Native / Expo, Feature-Based):** [uchekingsley/shoply-rider](https://github.com/uchekingsley/shoply-rider)
- **Backend API (Flask / PostgreSQL):** [uchekingsley/shoply-api](https://github.com/uchekingsley/shoply-api) — Live: `https://shoply-api-7wre.onrender.com`
- **Admin Dashboard (React / Vite):** [uchekingsley/shoply-admin](https://github.com/uchekingsley/shoply-admin) — Live: `https://uchekingsley.github.io/shoply-admin/`

## Documentation
See [`docs/README.md`](./docs/README.md) for the full developer documentation:
- [Ecosystem & Connection Guide](./docs/ECOSYSTEM.md)
- [API Integration](./docs/API_INTEGRATION.md)
- [Setup & Operations Runbook](./docs/SETUP_AND_RUNBOOK.md)


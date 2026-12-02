# Shoply Brand & UI Design Guidelines (v3.0 — Obsidian & Fresh Lime)

## 1. Brand Identity
- **Brand Personality:** Clean, modern, editorial Nigerian single-vendor superstore with floating pill navigation and soft rounded cards.
- **Primary Brand Color:** Obsidian Black (`#141414`) — primary typography, dark pill badges, and `Shop Now` CTAs.
- **Primary Action / Accent Color:** Fresh Lime (`#94C83D`) — `Add to Cart` pill buttons, active tab pill, active size chips, and promo hero banners.
- **Pressed Action State:** Deep Lime (`#7CB32E`).
- **Soft Lime Tint:** `#E8F3D6` (Light) / `#1F2E10` (Dark) — subtle active highlights.

## 2. Light & Dark Theme Tokens
| Token | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| `background` | `#FFFFFF` | `#0C0D0B` | Main screen canvas |
| `surface` | `#FFFFFF` | `#171916` | Cards, modals, floating pill bars |
| `backgroundSecondary` | `#F4F4F4` | `#171916` | Search inputs, product image containers |
| `text` | `#141414` | `#FAFAFA` | Primary headings & NGN prices |
| `textSecondary` | `#737373` | `#A3A3A3` | Supporting labels & metadata |
| `border` | `#E5E5E5` | `#2A2E27` | Subtle `1px` card borders & dividers |
| `primary` | `#94C83D` | `#94C83D` | Primary CTAs, active tabs, selected chips |

## 3. Component & Layout Rules
- **Floating Pill Navigation:** Bottom tab bar and PDP purchase bar use floating pill containers (`borderRadius: 9999` / `28px`) with soft elevation.
- **Circular Icon Buttons:** Header back, menu, cart, and wishlist heart buttons use clean circular surfaces (`borderRadius: 9999`).
- **Typography & Currency:** Always format prices in Nigerian Naira (`₦`) using `formatNaira()`.

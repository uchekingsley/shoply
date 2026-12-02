# Shoply Brand & UI Design Guidelines (v2.0 — Charcoal & Electric Mint)

## 1. Brand Identity
- **Brand Personality:** Clean, minimalist, fast, and trustworthy Nigerian single-vendor superstore.
- **Primary Brand Color:** Rich Charcoal (`#18181B`) — structure, headers, brand authority.
- **Primary Action / CTA Color:** Electric Mint (`#10B981`) — primary buttons, active tabs, badges, and checkout CTAs.
- **Pressed Action State:** Deep Mint (`#059669`).

## 2. Light & Dark Theme Tokens
| Token | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| `background` | `#FFFFFF` | `#09090B` | Main screen canvas |
| `surface` | `#FFFFFF` | `#18181B` | Cards, modals, bottom tab bar |
| `backgroundSecondary` | `#F4F4F5` | `#18181B` | Search inputs, image containers |
| `text` | `#18181B` | `#FAFAFA` | Primary headings & prices |
| `textSecondary` | `#71717A` | `#A1A1AA` | Supporting labels & metadata |
| `border` | `#E4E4E7` | `#27272A` | Card borders & dividers |
| `primary` | `#10B981` | `#10B981` | Primary CTAs, active tabs |

## 3. Typography & Spacing
- **Spacing Scale:** `4, 8, 12, 16, 20, 24, 32` (`Spacing.xs` to `Spacing.xxxl`).
- **Border Radius:** `10px` for inputs/buttons (`BorderRadius.md`), `12px` for product cards (`BorderRadius.lg`).
- **Currency:** Always format in Nigerian Naira (`₦`) using `formatNaira()`.

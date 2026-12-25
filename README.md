# TIỆM NGÀY XƯA — Vietnamese Specialty Coffee E-Commerce

> ***"Một chút xưa, một chút thơm."***  
> *A little nostalgia, a little aroma.*

![React](https://img.shields.io/badge/React-19.1-231A15?style=flat&logo=react&logoColor=C4A477)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-1F4035?style=flat&logo=typescript&logoColor=FAF7F2)
![Vite](https://img.shields.io/badge/Vite-6.3-231A15?style=flat&logo=vite&logoColor=C4A477)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.1-1F4035?style=flat&logo=tailwindcss&logoColor=FAF7F2)
![Status](https://img.shields.io/badge/Progress-Phase_3E.3_Frontend_QA_Complete-1F4035?style=flat)

> **Educational Portfolio Notice:** **TIỆM NGÀY XƯA** (*Tiem Ngay Xua Coffee*) is a personal learning and portfolio project built by a Data Science student to practice Full-stack Web Development, UI/UX design systems, and data-ready commerce architecture. **This is not a live commercial store** — all prices, SKUs, stock counts, and COD checkout orders are simulated demo data.

---

## Table of Contents

1. [Project Overview & Learning Goals](#1-project-overview--learning-goals)
2. [Design Direction — Dark Cinematic Luxury](#2-design-direction--dark-cinematic-luxury)
3. [Technology Stack](#3-technology-stack)
4. [Completed Features (Through Phase 3E.2)](#4-completed-features-through-phase-3e2)
5. [System Architecture](#5-system-architecture)
6. [Directory Structure](#6-directory-structure)
7. [Getting Started](#7-getting-started)
8. [Design Preview & Visual Assets](#8-design-preview--visual-assets)
9. [Development Progress & Roadmap](#9-development-progress--roadmap)
10. [Future Backend, PostgreSQL & Data Science Direction](#10-future-backend-postgresql--data-science-direction)
11. [Image Sources & Licensing](#11-image-sources--licensing)
12. [Author & Disclaimer](#12-author--disclaimer)

---

## 1. Project Overview & Learning Goals

**TIỆM NGÀY XƯA** focuses strictly on **whole-bean (`cà phê hạt nguyên chất`)** and **freshly ground Vietnamese coffee (`cà phê rang xay mộc`)** matched to everyday brewing methods (*Phin, Espresso/Moka, Pour-over, and Cold Brew*).

### Core Objectives
* Build a maintainable, real-world storefront following a **7-phase gated workflow** without unnecessary libraries or over-engineering.
* Practice strict **TypeScript data modeling** (`Product` + weight-based `ProductVariant` + structured flavor scores) so the Frontend service layer can transition cleanly from mock data to a FastAPI + PostgreSQL backend without rewriting UI components.
* Uphold an **Anti-Fake Policy**: zero fabricated brand history, zero fake reviews or customer counters, zero fake shipping fees or payment claims, and zero PII saved to `localStorage`.

---

## 2. Design Direction — Dark Cinematic Luxury

The visual system blends **Luxury Coffee Editorial × Vietnamese Nostalgia × Modern Interactive Experience** (officially locked in Phase 3A as **Option A — Dark Cinematic Luxury**):

| Role | Color Name | Hex | Usage |
| :--- | :--- | :--- | :--- |
| Deep Dark Canvas | Espresso Deep | `#18110E` | Header, Hero, Page Sub-banners, Footer |
| Warm Dark Canvas | Espresso Ink | `#231A15` | Taste Guide, Flavor Profile cards, Primary text on light |
| Brand Primary | Forest / Shutter Green | `#1F4035` | Brand Story band, Primary CTAs on light surfaces |
| Light Primary Canvas | Classic Cream | `#FAF7F2` | Product Gallery, Shop Catalog, Product Detail, Forms |
| Light Secondary Surface | Warm Be | `#EFEAE0` | Origin Atlas band, Toolbar strips, Order summary boxes |
| Restrained Accent (≤ 2%) | Brick Red | `#973F32` | Subtle status tags and brand seal drop |
| Metallic Highlight (Dark-only text) | Antique Brass | `#C4A477` | Hero italic accent, Hover Glow, Scroll Progress, Flavor bars on dark (`7.93:1` on `#18110E`, `7.25:1` on `#231A15`) |
| Warm Highlight (Light-surface text) | Burnished Brass | `#7A5628` | Warm accents on `#FAF7F2` / `#EFEAE0` |

* **Typography:** `Lora` (editorial serif, weights `400/500/600` + `Italic 400/500`) paired with `Be Vietnam Pro` (Vietnamese-optimized UI sans-serif, `tabular-nums` for prices and quantities).
* **Three-Layer Design Tokens:** `Primitive → Semantic → Component` synced across `assets/design-tokens.json`, `assets/design-tokens.css`, and `frontend/src/styles/design-tokens.css`.
* **Motion System (`motion.css` + `useRipple.ts`):** Pure CSS + `requestAnimationFrame` + `IntersectionObserver` (no third-party animation packages) with full `@media (prefers-reduced-motion: reduce)` support.

---

## 3. Technology Stack

### Currently Implemented (Frontend — Phases 1 to 3E.2)

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **UI Framework** | React `19.1` + TypeScript `5.8` | Component-driven UI with strict typing (`0` `any`) |
| **Build Tool** | Vite `6.3` | Fast HMR dev server & production bundling |
| **Styling** | Tailwind CSS `4.1` (`@theme inline`) | Token-driven utility styling without hardcoded hex values |
| **Routing & Code Splitting** | React Router DOM `7.6` + `React.lazy` | 14 storefront routes + 404, URL query sync, route-level lazy chunks (`-30.5%` initial JS) |
| **Icons** | `lucide-react` + custom `1.5px` SVG | Consistent line-art icons & brewing vessel illustrations |
| **State & Persistence** | React Context + `localStorage` | Cart (`tnx_cart_v1`) & non-PII simulated order history (`tnx_demo_orders_v1`) |

### Planned for Upcoming Phases *(Not Yet Implemented)*

| Layer | Planned Technology | Target Phase |
| :--- | :--- | :--- |
| **Backend API** | Python FastAPI + Pydantic + JWT Auth | Phase 4 |
| **Database & ORM** | PostgreSQL + SQLAlchemy + Alembic Migrations | Phase 4 |
| **Admin Dashboard** | Role-protected `/admin` catalog, inventory & order fulfillment | Phase 6 |
| **Data Science / AI** | Flavor analytics, taste-based recommendations, demand forecasting | Post-MVP |

---

## 4. Completed Features (Through Phase 3E.2)

* **Dark Cinematic Homepage (`/`):**
  * Sticky Espresso glass Header with **Header Scroll Morph**, `2px` Antique Brass **Scroll Progress Bar**, **Hover Glow**, **Click Bounce**, live Search drawer (`Escape` + mutex), **Account (`/account`)**, and synchronized **Cart (`/cart`)** badge pop.
  * Full-bleed **Cinematic Hero** with right-aligned phin photography, warm ambient lighting, desktop-only subtle Parallax, italic Antique Brass slogan accent, and Ripple CTAs.
  * **Featured Products** gallery with harmonized real coffee bean photography, single unified filter bar, and 4 UI states (`Loading`, `Error`, `Empty`, `Out of Stock`).
  * Asymmetric `7/5` **Brand Story** band on Deep Forest Green (`#1F4035`) with subtle Image Reveal.
  * Interactive **4-Region Origin Atlas** (*Cầu Đất, Buôn Ma Thuột, Sơn La, Khe Sanh*) with verified Wikimedia Commons local landscape photography, WAI-ARIA keyboard arrow tabs, crossfade transitions, and filtered catalog links.
  * **Editorial Tasting Sheet** (`#chon-gu`) on Deep Espresso with 4 custom brewing vessel SVG icons, Antique Brass `role="meter"` flavor bars, and dynamic product recommendations.
* **Product Catalog (`/products` — Phase 3C):**
  * Dark Espresso opening banner + Cream product grid matching Homepage `<ProductCard />`.
  * 6 separated filters (**Format**, **Brewing Method**, **Origin**, **Bean Type**, **Roast Level**, **In-Stock Only**), keyword search, price sort (`asc/desc`), full **URL query synchronization** with Back/Forward support and invalid-parameter detection.
  * Slide-over mobile filter drawer with backdrop dim, `Escape` handling, and smooth list transitions.
* **Product Detail (`/products/:slug` — Phase 3C):**
  * Dark Espresso Breadcrumb strip, `5/7` Luxury Editorial layout, harmonized `4:5` bean image + attribution link, dynamic weight (`250g / 500g / 1kg`) & grind selectors, stock-capped quantity stepper, Ripple **Add to Cart**, Dark Espresso **Antique Brass Flavor Profile**, related products, and dedicated 404 handling.
* **Shopping Cart (`/cart`), Simulated COD Checkout (`/checkout`, `/order-confirmation/:orderCode`) & Customer Account (`/account`, `/login`, `/register`) — Phase 3D:**
  * Unified Dark Espresso opening banner (`PageBanner`) paired with Classic Cream & Warm Be editorial surfaces.
  * Live price & stock synchronization against `productService`, cross-grind variant stock enforcement, resilient `localStorage` sanitization.
  * Form validation with auto-focus on first invalid field, synchronous double-submit lock, simulated COD order generation with **zero PII stored in `localStorage`**, and Dark Espresso animated Antique Brass Success Checkmark.
  * Boutique customer account with order history search, status filter, date sort, expandable detail view, safe history clearing (preserving cart), and locked preview-only `/login` & `/register` forms (zero fake auth/JWT).
* **Advanced 3D Motion Interactions (`Phase 3E.2` — Lightweight CSS + React, Zero Extra Dependencies):**
  * **3D Tilt Product Card (`useTilt.ts` + `ProductCard.tsx`):** CSS `perspective(1050px)` + `preserve-3d` layered depth (`max 6°`), cursor-tracking Antique Brass sheen via `requestAnimationFrame` (`0` React state updates on `pointermove`), auto-disabled on touch & `prefers-reduced-motion`.
  * **Cinematic Multi-layer Parallax (`HeroSection.tsx`):** 3 independent depth layers (right-aligned phin photo, warm golden light shaft, foreground typography locked `≤ 3.5px`), auto-paused when offscreen or hidden.
  * **Luxury 3D Button (`Button.tsx` + `motion.css`):** Restrained `2.5px` physical bevel depth, hover lift, tactile press depression, and pointer-coordinate Ripple across Forest Green, Classic Cream, and Antique Brass Outline variants.
  * **WebGL Decision Note:** An experimental Three.js 3D coffee phin model was prototyped and evaluated on a standard laptop; it was intentionally **removed** due to frame stutter and WebGL context loss so the storefront stays fast, stable, and accessible on everyday hardware (`367.76 kB` raw / `111.90 kB` gzip entry JS, `0` WebGL chunks). See [docs/architecture-3d-motion.md](docs/architecture-3d-motion.md).
* **Brand, Support, Legal Pages & Route-Level Code Splitting (`N16`) — Phase 3D:**
  * Synchronized `/about` (alternating Cream, Deep Forest Green & Warm Be with 4 local regional landscapes), `/contact` (locked preview form, no fabricated contact details), `/policies/shipping` & `/policies/returns` (explicitly labeled draft policies), `/image-sources`, and `404`.
  * Route-level `React.lazy` + `Suspense` + `RouteErrorBoundary` inside `SiteLayout` (keeping `HomePage` eager and `Header/Footer/CartContext` persistent), cutting initial entry JS from **`524.67 kB`** (`140.57 kB` gzip) down to **`364.71 kB`** (`110.86 kB` gzip) in Phase 3D (`367.76 kB` / `111.90 kB` gzip after Phase 3E.2 CSS+React 3D interactions).

---

## 5. System Architecture

```text
┌──────────────────────────────────────────────────────────────────────────┐
│                        FRONTEND (Implemented: Phase 3E.2)                │
│  React 19 + TypeScript + Vite + Tailwind CSS v4 + React Router 7         │
│                                                                          │
│  Pages (/ , /products, /products/:slug, /cart, /checkout, /account, ...) │
│          │                                                               │
│          ▼                                                               │
│  Shared Context & UI (SiteLayout, CartContext, Design Tokens, Motion)    │
│          │                                                               │
│          ▼                                                               │
│  Service Layer (frontend/src/services/)                                  │
│   ├── productService.ts   ──▶ Mock Data (Phase 2–3) ──▶ [Phase 5 API]    │
│   ├── cartService.ts      ──▶ localStorage (tnx_cart_v1, synced prices)  │
│   └── orderService.ts     ──▶ localStorage (tnx_demo_orders_v1, 0 PII)   │
└──────────────────────────────────────────────────────────────────────────┘
                                   │
                                   ▼  (Planned: Phases 4–5)
┌──────────────────────────────────────────────────────────────────────────┐
│                 BACKEND & DATABASE (Planned — Not Yet Built)             │
│  Python FastAPI (routers -> services -> models) + PostgreSQL             │
│  JWT Auth · Bcrypt/Argon2 · Transactional Stock Deduction · Order Snap   │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 6. Directory Structure

```text
DESIGN WEB COFFEE/
├── AGENTS.md                         # Project engineering, brand & security rules
├── DESIGN_SYSTEM.md                  # Visual language, layout, typography & components
├── PRODUCT.md                        # Product scope, users, principles & constraints
├── README.md                         # Portfolio documentation (this file)
├── .gitignore                        # Excludes builds, caches, secrets & AI runtimes
├── assets/
│   ├── brand/                        # Master SVG wordmarks & favicon
│   ├── design-tokens.css             # 3-layer CSS design tokens (v2.0)
│   └── design-tokens.json            # W3C-style JSON token source of truth
├── docs/
│   ├── brand-guidelines.md           # Brand voice, palette, logo rules & anti-fake policy
│   ├── image-sources.md              # Full image attribution, edits & CC licenses
│   ├── progress.md                   # Detailed milestone log & QA tracking
│   ├── phase-3a-option-a-design-spec.md  # Measured Option A design contract
│   └── concepts/phase-3a/            # Comp-first standalone interactive HTML prototypes
└── frontend/
    ├── index.html                    # Entry HTML (Lora & Be Vietnam Pro, LCP preload)
    ├── package.json                  # Minimal production dependencies
    ├── public/
    │   ├── brand/favicon.svg
    │   └── images/                   # 10 optimized WebP assets (beans, regions, hero, story)
    └── src/
        ├── components/               # home/, layout/, product/, ui/
        ├── context/                  # CartContext.tsx
        ├── data/                     # mockProducts.ts (structured demo dataset)
        ├── hooks/                    # useRipple.ts
        ├── pages/                    # 14 storefront page components
        ├── services/                 # productService, cartService, orderService
        ├── styles/                   # design-tokens.css, index.css, motion.css
        ├── types/                    # coffee.ts, cart.ts, order.ts
        └── utils/                    # catalogQuery.ts, scroll.ts
```

---

## 7. Getting Started

### Prerequisites
* **Node.js** `20+` and **npm** `10+`

### Run Locally

```bash
# 1. Clone the repository
git clone https://github.com/huynhtamtri2006-gif/design-web.git
cd design-web/frontend

# 2. Install dependencies
npm install

# 3. Start the Vite development server
npm run dev
```

Open **`http://localhost:5173/`** in your browser.

### Build & Automated QA Verification

```bash
npm --prefix frontend run build
npm --prefix frontend run test:qa
```

* See [docs/frontend-qa-report.md](docs/frontend-qa-report.md) for the complete QA matrix, fixed issues, bundle metrics (`368.21 kB` raw / `112.07 kB` gzip entry JS), and manual browser checklist.
* See [docs/frontend-handover.md](docs/frontend-handover.md) for the Backend (FastAPI + PostgreSQL) integration handover plan.

---

## 8. Design Preview & Visual Assets

* **Standalone Phase 3A Visual Comp:** You can also open `docs/concepts/phase-3a/option-a-dark-cinematic.html` directly in any browser (no build step required) to toggle between **Desktop (`1440px`)**, **Mobile (`375px`)**, **Reduced Motion simulation**, and the **Moodboard & Motion Lab**.
* **Optimized WebP Media (`frontend/public/images/`):**
  * 4 harmonized real coffee bean close-ups (`800×1000` WebP)
  * 4 real Vietnamese regional landscape photographs (`960×600` WebP)
  * 2 editorial demo visuals (`hero-phin.webp`, `story-roast.webp`)

---

## 9. Development Progress & Roadmap

- [x] **Phase 1:** Brand Identity & 3-Layer Design System (`AGENTS.md`, `DESIGN_SYSTEM.md`, `brand-guidelines.md`, `design-tokens.*`)
- [x] **Phase 2.1:** Frontend Setup, Homepage & 7-Step Impeccable Refinement + Foundation Lock (`N1–N7`)
- [x] **Phase 2.2A:** Shop Catalog (`/products`) with 6 Separated Filters & URL Query Sync + Product Detail (`/products/:slug`)
- [x] **Phase 2.2B:** Frontend Shopping Cart (`/cart`, `CartContext`, `localStorage`, stock-synced totals)
- [x] **Phase 2.2C:** Simulated COD Checkout (`/checkout`, zero-PII `orderService`, `/order-confirmation/:orderCode`)
- [x] **Phase 2.2D:** Customer Account & Order History (`/account`, locked `/login` & `/register` previews)
- [x] **Phase 2.2E:** Brand & Support Pages (`/about`, `/contact`, `/policies/shipping`, `/policies/returns`)
- [x] **Phase 3A:** Comp-First Luxury Editorial Redesign Concept (Option A locked + Final Visual Refinement)
- [x] **Phase 3B:** Dark Cinematic Luxury Homepage, Shared UI & 8 Verified WebP Assets
- [x] **Phase 3C:** Product Catalog (`/products`) & Product Detail (`/products/:slug`) Redesign
- [x] **Phase 3D:** Sync Remaining Storefront Pages (`/cart`, `/checkout`, `/order-confirmation`, `/account`, `/login`, `/register`, `/about`, `/contact`, `/policies/*`, `/image-sources`, `404`) & Route Code-Splitting (`React.lazy` + `Suspense` + `RouteErrorBoundary`, `-30.5%` initial JS)
- [x] **Phase 3E.1 & 3E.2:** Advanced 3D Motion Lab + Production 3D Tilt Cards, Multi-layer Hero Parallax, and Luxury 3D Buttons (WebGL Phin model evaluated & removed for everyday-device stability; see `docs/architecture-3d-motion.md`)
- [x] **Phase 3E.3:** Final Frontend QA & Stabilization (`npm run test:qa` 17-route SSR + logic suite, `320px` header & mobile drawer focus-trap fixes, `docs/frontend-qa-report.md` & `docs/frontend-handover.md`) — *Awaiting owner manual browser sign-off for Frontend Freeze*
- [ ] **Phase 4:** Backend (Python FastAPI) & PostgreSQL Database Setup
- [ ] **Phase 5:** Connect Frontend Services to Live FastAPI REST API
- [ ] **Phase 6:** Admin Dashboard (`/admin` — Product, Inventory & Order Management)
- [ ] **Phase 7:** Full Testing & Deployment

---

## 10. Future Backend, PostgreSQL & Data Science Direction

*(Planned for Phase 4 and post-MVP — not yet implemented in this repository)*

* **Backend & Security (Phase 4):** 3-layer FastAPI architecture (`routers/ → services/ → models/`), SQLAlchemy ORM + Alembic migrations, bcrypt/argon2 password hashing, JWT authentication with server-side RBAC for `/admin/*`, and **transactional stock deduction** with server-authoritative pricing.
* **Data-Ready Schema for Data Science (Post-MVP):** Every product already models structured sensory dimensions (`origin`, `bean_type`, `process_method`, `roast_level`, `acidity_score`, `bitterness_score`, `body_score`, `flavor_notes`), and every order captures immutable item snapshots (`unit_price`, `weight_grams`, `grind_id`, `quantity`). This schema is designed to support future:
  * Content-based taste profile matching & personalized coffee recommendations.
  * Cohort & repurchase analytics by roast level, grind preference, and package weight.
  * Inventory demand forecasting across seasonal harvests.

---

## 11. Image Sources & Licensing

All real coffee bean photographs and Vietnamese regional landscape photographs are sourced from **Wikimedia Commons** under open licenses (**Public Domain**, **CC0 1.0**, **CC BY 2.0**, **CC BY-SA 2.0 / 3.0 / 4.0**), with full author attribution, license links, crop/color adjustments, and ShareAlike derivative notices published in:

* [docs/image-sources.md](docs/image-sources.md)
* In-app attribution page: `/image-sources` (accessible from the site Footer)

Regional landscape photos illustrate local geography (*Cầu Đất, Đắk Lắk, Sơn La, Khe Sanh*) and are **not** presented as proprietary commercial coffee farms. Hero and Brand Story visuals (`hero-phin.webp`, `story-roast.webp`) are clearly labeled as AI-generated editorial demo visuals to be replaced with original photography if ever launched commercially.

---

## 12. Author & Disclaimer

* **Author:** [@huynhtamtri2006-gif](https://github.com/huynhtamtri2006-gif)
* **Repository:** [https://github.com/huynhtamtri2006-gif/design-web](https://github.com/huynhtamtri2006-gif/design-web)
* **Disclaimer:** Created strictly for Full-stack Web Development & Data Science education and personal portfolio demonstration. No real transactions, payments, or commercial deliveries occur on this website.

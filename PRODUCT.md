# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary (balanced across two core groups):**
  - **Daily & office coffee drinkers (22–38):** People buying whole-bean or freshly ground Vietnamese coffee for regular daily brewing (Phin, Espresso/Moka Pot, Cold Brew) who need fast selection of the right weight and grind size with dependable ordering.
  - **Vietnamese specialty coffee explorers (20–32):** People curious about local Vietnamese growing regions (Cầu Đất – Đà Lạt, Buôn Ma Thuột, Sơn La, Khe Sanh), bean varieties, processing methods, roast levels, and flavor profiles, including newcomers transitioning to unflavored whole-bean/ground coffee.
- **Secondary (Phase 6):**
  - **Store administrator / roastery operator:** Manages coffee catalog, weight-based variants (`250g / 500g / 1kg`), stock inventory, and order fulfillment states via `/admin`.

## Product Purpose

- Serve as a **Full-stack Web + Data Science learning and portfolio project** built by a Data Science student that faithfully models a real-world Vietnamese specialty coffee e-commerce store end to end (storefront discovery → variant/grind selection → cart & order placement → inventory-safe backend processing → admin fulfillment).
- Maintain clean, structured product attributes (`origin`, `bean_type`, `process_method`, `roast_level`, `acidity_score`, `bitterness_score`, `body_score`, `flavor_notes`) and order snapshots from day one so future Data Science and AI extensions (analytics, taste-based recommendations, demand forecasting) can be added without redesigning the core data model.
- **Success means:** Every core e-commerce workflow works truthfully end to end with clean, maintainable, well-scoped code (no bloat or over-engineering), strict security hygiene, authentic Vietnamese coffee brand identity, and zero fabricated claims.

## Positioning

- **100% unflavored, transparently documented Vietnamese coffee (`rang mộc`) tailored to each brewing method:** Every product clearly discloses growing region, bean variety, processing method, roast level, and flavor profile, and lets buyers choose whole bean or grind matched to their exact brewer (Phin, Espresso, Pour-over, Cold Brew).

## Operating Context

- **Product lifecycle (7-phase gated workflow defined in `AGENTS.md`):**
  1. Brand Identity & Design System *(completed)*
  2. Frontend Storefront with TypeScript Mock Data (`2.1` Homepage completed; `2.2` remaining pages next)
  3. UI/UX, Responsive & Accessibility Review
  4. Backend (FastAPI) & PostgreSQL setup
  5. Frontend–Backend API integration
  6. Admin Dashboard (`/admin`)
  7. Testing & Deployment
- **Buyer workflows:** Browse by coffee format or brewing method, search/filter catalog, inspect flavor profile, select weight variant (`250g / 500g / 1kg`) and grind type, manage cart, place simulated COD/bank-transfer order, track order status, and read shipping/returns policies or send contact inquiries.
- **Admin workflows (Phase 6):** Review core store metrics, CRUD products and weight-level inventory, advance order statuses (`Chờ xác nhận → Đang rang & đóng gói → Đang giao → Hoàn thành / Đã hủy`) with stock restoration on cancellation.
- **Local development entry:** Vite frontend in `frontend/` (`npm run dev`, default `http://127.0.0.1:5173/`).

## Capabilities and Constraints

- **In scope (MVP):**
  - Whole-bean (`cà phê hạt nguyên chất`) and ground coffee (`cà phê rang xay`) only.
  - Storefront pages: Home (`/`), Shop/Catalog (`/products`), Product Detail (`/products/:slug`), About (`/about`), Contact (`/contact`), Shipping Policy (`/policies/shipping`), Returns Policy (`/policies/returns`), Cart (`/cart`), Checkout (`/checkout`), Account/Order History (`/account`), Admin (`/admin`), and `404`.
  - Mandatory 4 UI states across data flows: `Loading`, `Error`, `Empty`, and `Out of Stock`.
  - Mock data in Phase 2 routed cleanly through `frontend/src/services/` using TypeScript interfaces matching the future PostgreSQL schema (`Product` + `ProductVariant`).
  - Honest signaling for unbuilt phases: never fake working checkout, authentication, or backend persistence before those phases are implemented.
- **Out of scope (MVP — deferred to post-MVP):**
  - Real online payment gateway integration (VNPay/MoMo/Stripe).
  - AI / Machine Learning features (recommendations, forecasting, chatbot).
  - Non-coffee categories (bottled cold brew, brewing gear, gift boxes), multi-branch operations, realtime chat, and customer reviews.
- **Engineering constraints:**
  - Fixed stack: ReactJS, TypeScript, Vite, Tailwind CSS, React Router (Frontend); Python FastAPI (Backend); PostgreSQL (Database, starting Phase 4); Git & GitHub.
  - Lean engineering discipline: avoid unnecessary abstractions or extra dependencies; enforce strict backend security (password hashing, JWT, server-side RBAC, Pydantic validation, SQLAlchemy ORM, transactional stock deduction, CORS, `.env` hygiene).
- **Open / undecided decisions:**
  - Commercial launch details (real business address, phone number, email, final retail prices, and shipping fees) are intentionally left as labeled demo values until/unless the project transitions into a live commercial shop.

## Brand Commitments

- **Brand name:** **TIỆM NGÀY XƯA** (English reference: *Tiem Ngay Xua Coffee*).
- **Slogan:** *"Một chút xưa, một chút thơm."*
- **Language:** Natural, accurate Vietnamese with proper diacritics (`vi-VN`), VND pricing formatted cleanly (e.g., `185.000₫`).
- **Voice & personality:** Mộc mạc (unpretentious), chậm rãi (unhurried), am hiểu (knowledgeable without talking down), chỉn chu (careful and transparent).
- **Binding aesthetic reference:** Vietnamese Nostalgia combined with Modern Editorial, documented in `docs/brand-guidelines.md`, `DESIGN_SYSTEM.md`, and `assets/design-tokens.css` (do not overload with cluttered vintage ornament or generic AI templates).
- **Existing brand assets:** `assets/brand/logo-wordmark-dark.svg`, `assets/brand/logo-wordmark-light.svg`, `assets/brand/favicon.svg` (mirrored to `frontend/public/brand/`).

## Evidence on Hand

- **Existing documentation:** `AGENTS.md`, `docs/brand-guidelines.md`, `DESIGN_SYSTEM.md`, `assets/design-tokens.json`, `assets/design-tokens.css`.
- **Existing frontend demo (Phase 2.1):** `frontend/` with Homepage, structured mock catalog (`frontend/src/data/mockProducts.ts`), and 5 locally generated demo photographs (`frontend/public/images/hero-phin.jpg`, `story-roast.jpg`, `product-bmt-robusta.jpg`, `product-cau-dat.jpg`, `product-son-la.jpg`).
- **Absences — must NOT be fabricated:**
  - No founding year or multi-generation brand history (never invent *"Từ năm 19xx"* or *"3 đời rang xay"*).
  - No customer counts, satisfaction percentages, or press/award claims.
  - No fake customer reviews or testimonials.
  - Real studio photos of branded packaging, real store address/phone/email, and real inventory numbers do not exist yet; current demo content and images must remain clearly labeled as demo until replaced.

## Product Principles

1. **Honesty over hype:** Never fabricate history, statistics, reviews, or working features; communicate demo data and upcoming phases transparently.
2. **Clarity for coffee newcomers and enthusiasts alike:** Surface origin, roast level, flavor profile, and brewing/grind guidance in plain Vietnamese so anyone can choose confidently.
3. **Lean, readable engineering:** Prefer simple, modular architecture and minimal dependencies that a student can understand, maintain, and extend cleanly.
4. **Data-ready by design:** Keep product flavor attributes and order item snapshots cleanly structured from MVP so future Data Science and AI features plug in naturally.
5. **Respect phase discipline:** Build and verify one phase at a time; never jump ahead to backend, database, or post-MVP features without confirmation.

## Accessibility & Inclusion

- **Standard:** WCAG 2.1 Level AA across desktop (`1280px+`), tablet (`768px`), and mobile (`375px`).
- **Requirements:** Text contrast `>= 4.5:1`; mobile touch targets `>= 44×44px`; visible keyboard focus states; explicit `<label>` and inline error feedback on all form inputs; Vietnamese `aria-label` on icon-only controls and `aria-hidden="true"` on decorative icons; full respect for `prefers-reduced-motion`; never rely on color alone to convey state.

# BookStore — Full-Stack Mobile Application

## 1. Project Overview
**BookStore** is a full-stack mobile e-commerce application built with **React Native**, **TypeScript**, **Expo (SDK 58)**, and **Supabase**. It allows users to browse a catalog of books, search and filter by genre or favorites, inspect book details and community reviews, manage a persistent shopping cart, complete a multi-step checkout, and view their order history.

---

## 2. Project Description
This project prepares the BookStore mobile application for production deployment through systematic testing (unit, component, and auth integration), defect resolution, Supabase Row Level Security (RLS) verification, React Native performance optimization, Git/GitHub version control, and Expo Application Services (EAS) build configuration.

---

## 3. Application Features
- **Authentication & Protected Routes:** Email/password Sign Up and Sign In via Supabase Auth, session persistence via `expo-sqlite/localStorage`, and route guards via `expo-router` `Stack.Protected`.
- **Book Catalog & Search:** Two-column grid of books with live search by title/author and category chips (`All`, `Favorites`, `Fiction`, `Sci-Fi`, `Self-Help`, `Fantasy`, `Romance`).
- **Favorites:** Toggle favorite books synced with the Supabase `favorites` table per authenticated user.
- **Book Details & Reviews:** Modal detail view with ratings breakdown, description, and Supabase-backed user reviews.
- **Persistent Cart & Multi-Step Checkout:** Add/update/remove cart items synced with `cart_items`, followed by a 3-step checkout (Shipping, Payment, Review) that creates records in `orders` and `order_items`.
- **Order History:** View past orders, line items, shipping city, status, and totals (`src/app/orders.tsx`).
- **Light / Dark Theme:** System-aware theme toggle (`ThemeProvider`).

---

## 4. Technology Stack
| Layer | Technology | Version |
|---|---|---|
| Mobile Framework | React Native | `0.88.1` |
| Language | TypeScript | `~6.0.3` |
| Platform / Routing | Expo & Expo Router | `~58.1.1` / `~58.0.34` |
| Backend / Auth / DB | Supabase (`@supabase/supabase-js`) | `^2.120.0` |
| Testing | Jest & React Native Testing Library | `^30.5.2` / `^14.1.1` |
| Linting | ESLint (`eslint-config-expo`) | `^9.0.0` |
| Build Service | Expo Application Services (EAS) | `eas.json` (`>= 16.0.0`) |

---

## 5. Installation and Setup Instructions
1. **Clone the repository:**
   ```bash
   git clone <your-github-repo-url>
   cd ReactNativeTemplate
   ```
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your Supabase project credentials (never commit `.env`):
   ```bash
   cp .env.example .env
   ```
4. **Initialize Supabase database:**
   Open the Supabase SQL Editor and execute [`supabase/schema.sql`](supabase/schema.sql) to create tables, indexes, grants, RLS policies, and seed book data.

---

## 6. Required Dependencies
Key runtime dependencies (from `package.json`):
- `expo`, `expo-router`, `expo-constants`, `expo-device`, `expo-image`, `expo-splash-screen`, `expo-sqlite`
- `react`, `react-native`, `react-native-safe-area-context`, `react-native-screens`, `react-native-gesture-handler`, `react-native-reanimated`
- `@supabase/supabase-js`, `react-native-url-polyfill`, `@expo/vector-icons`

Development & testing dependencies:
- `typescript`, `eslint`, `eslint-config-expo`, `jest`, `jest-expo`, `@testing-library/react-native`, `@types/jest`

---

## 7. Environment Variables
*(Names and descriptions only — never commit actual keys or secrets.)*

| Variable Name | Description |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | Your Supabase project API URL (e.g., `https://<project-ref>.supabase.co`). |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public Supabase anon/publishable client key safe for mobile client usage with RLS enabled. |

---

## 8. Instructions for Running the Application
- **Start Expo development server:**
  ```bash
  npm start
  ```
- **Run on Android emulator/device:**
  ```bash
  npm run android
  ```
- **Run on iOS simulator (macOS):**
  ```bash
  npm run ios
  ```
- **Run on Web:**
  ```bash
  npm run web
  ```

---

## 9. Build and Deployment Commands (EAS)
Configured in [`eas.json`](eas.json) and [`app.json`](app.json):
- **Development build (internal):**
  ```bash
  npx eas-cli build --profile development --platform android
  ```
- **Preview build (internal APK for testing):**
  ```bash
  npx eas-cli build --profile preview --platform android
  ```
- **Production build (Android App Bundle `.aab`):**
  ```bash
  npx eas-cli build --profile production --platform android
  ```

---

## 10. Database Schema & Entity Relationship Diagram (ERD)
Defined in [`supabase/schema.sql`](supabase/schema.sql):

```mermaid
erDiagram
    AUTH_USERS ||--o{ FAVORITES : "owns"
    AUTH_USERS ||--o{ CART_ITEMS : "owns"
    AUTH_USERS ||--o{ ORDERS : "places"
    AUTH_USERS ||--o{ ORDER_ITEMS : "owns"
    AUTH_USERS ||--o{ REVIEWS : "writes"
    AUTH_USERS ||--|| PROFILES : "has"
    BOOKS ||--o{ FAVORITES : "in"
    BOOKS ||--o{ CART_ITEMS : "in"
    BOOKS ||--o{ ORDER_ITEMS : "referenced_by"
    BOOKS ||--o{ REVIEWS : "has"
    ORDERS ||--|{ ORDER_ITEMS : "contains"
```

Tables:
- `public.books` — Catalog of books (`id`, `title`, `author`, `price`, `rating`, `cover`, `genre`, `description`)
- `public.favorites` — Per-user favorite book IDs (`user_id`, `book_id`)
- `public.cart_items` — Per-user shopping cart items (`user_id`, `book_id`, `quantity`)
- `public.orders` — Customer orders (`id`, `user_id`, `subtotal`, `shipping_cost`, `tax`, `total`, shipping fields, `status`)
- `public.order_items` — Line items per order (`order_id`, `user_id`, `book_id`, `quantity`, `unit_price`)
- `public.reviews` — Book reviews (`book_id`, `user_id`, `author_name`, `rating`, `comment`)
- `public.profiles` — User shipping profile (`id`, `full_name`, `email`, `phone`, `address`, `city`, `zip`)

---

## 11. Supabase Configuration & Security
- **Row Level Security (RLS):** Enabled on all 7 tables in `public`.
  - `books` & `reviews`: Public `SELECT` for `anon` and `authenticated`; `reviews` `INSERT`/`UPDATE`/`DELETE` restricted to `(select auth.uid()) = user_id`.
  - `favorites`, `cart_items`, `orders`, `order_items`: Restricted to `authenticated` users where `(select auth.uid()) = user_id`.
  - `profiles`: Restricted to `authenticated` users where `(select auth.uid()) = id`.
- **Credential Hygiene:** `.env` is excluded via `.gitignore`; no `service_role` key is present anywhere in client code or Git history.

---

## 12. Testing Procedures
- **Run automated test suite (Jest + React Native Testing Library):**
  ```bash
  npm test
  ```
  Covers:
  - Unit tests: `src/utils/__tests__/bookstore.test.ts` (filtering, cart/tax/shipping calculations, auth validation)
  - Component tests: `src/components/__tests__/components.test.tsx` (`BookCard`, `SearchBar`, `CategoryChips`)
  - Auth integration tests: `src/context/__tests__/auth-integration.test.tsx` (`AuthProvider` + `SignInScreen` login/signup/error handling)
- **Type checking & linting:**
  ```bash
  npx tsc --noEmit
  npm run lint
  ```

---

## 13. Debugging Records Summary
1. **TypeScript 6 `baseUrl` Deprecation (`TS5101`):** Added `"ignoreDeprecations": "6.0"` and `"types": ["jest"]` in `tsconfig.json`.
2. **ESLint `react-hooks/refs` & `purity` Errors (44 problems → 0):** Replaced `useRef(new Animated.Value(...)).current` with `useState(() => new Animated.Value(...))[0]`, moved `generateOrderId` to module scope in `checkout.tsx`, removed unused `useEffect` in `theme-context.tsx`, and stripped UTF-8 BOMs from `books.ts` and `toast.tsx`.
3. **Jest `expo-modules-core` Resolution Failure:** Mapped `expo-modules-core` in `jest.config.js` to `node_modules/expo/node_modules/expo-modules-core`.
4. **RNTL v14 Async `render` & `fireEvent`:** Updated component and integration tests to `await render(...)`, `screen`, and `await fireEvent(...)`.

---

## 14. Known Issues and Limitations
- **Live Network / Device Evidence:** Automated tests mock Supabase auth calls; live multi-user RLS screenshots, GitHub push, and EAS Android `.apk` installation on a physical device/emulator must be executed in an authenticated live environment.
- **iOS Build:** Actual iOS `.ipa` compilation requires an Apple Developer account and macOS/EAS credentials; iOS configuration (`bundleIdentifier`) is prepared in `app.json`.

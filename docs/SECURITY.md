# Security Architecture & Threat Model

## 1. Zero Data Leakage & Public Projection Controls
- **Threat:** Exposing borrower PII (`customerName`, `studentId`, `whatsappNumber`) or internal loan financials (`cashGiven`, `repaymentDue`, `estimatedValue`) through Server Component props, API responses, or client serialization.
- **Controls:**
  - `getPublicForSaleItems()` in `src/db/queries.ts` executes a column-projected Drizzle `select({ id, itemName, conditionNotes, imageData, resalePrice })` filtered strictly by `eq(items.status, "FOR_SALE")`.
  - The public `PublicStoreItem` DTO interface contains only `id`, `loanCode`, `itemName`, `conditionNotes`, `imageData`, and `resalePrice`.
  - No public API endpoint returns `items` rows; public mutations do not exist.

---

## 2. Single-Admin Authentication & Session Hardening
- **No Public Registration:** Zero `/register` or `/signup` routes exist. Authentication accepts a single operator configured via `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH` (`bcryptjs`, 12 salt rounds).
- **Constant-Time Verification:** `verifyAdminCredentials()` always executes `bcryptjs.compare()` (using a dummy bcrypt hash if the email does not match) to prevent timing-based email enumeration.
- **Brute-Force Rate Limiting:** `src/lib/auth.ts` enforces an in-memory sliding-window rate limiter (max 5 failed attempts per client IP per 15-minute window).
- **JWT Session Cookie (`src/lib/session.ts`):**
  - Signed with `jose` (`HS256`, issuer + audience claims, 8-hour TTL).
  - Stored in `campus_pawn_admin_session` with `HttpOnly: true`, `SameSite: "strict"`, `Path: "/"`, and `Secure: true` in production.
- **Defense-in-Depth Route & Action Authorization:**
  1. `src/middleware.ts` validates the JWT cookie on every `/admin/:path*` request and redirects unauthenticated visitors to `/login`.
  2. `src/app/admin/page.tsx` checks `getAdminSession()` server-side before fetching dashboard data.
  3. Every Server Action in `src/actions/loans.ts` calls `await requireAdminSession()` as its first operation before parsing or mutating database state.

---

## 3. Database Isolation
- `src/db/index.ts`, `src/db/queries.ts`, and `src/lib/auth.ts` begin with `import "server-only";`, guaranteeing a build-time error if accidentally imported into a Client Component.
- Runtime queries use Neon's pooled connection (`DATABASE_URL`), while schema migrations use the unpooled direct connection (`DIRECT_URL`).

---

## 4. Input Sanitization & Server-Side Invariants
- **Zod Validation (`src/lib/validation.ts`):**
  - Enforces integer LKR bounds (`estimatedValue >= 2000`, `1 <= days <= 30`, `extraDays` 1–30, `resalePrice >= 100`).
  - Validates Sri Lankan WhatsApp numbers (`^947\d{8}$`) and safe alphanumeric Student IDs.
  - Strictly validates `imageData` as a base64 JPEG/PNG/WebP data URI (`<= 450,000` chars) or `https://` URL, explicitly blocking `image/svg+xml` and `javascript:` payloads to prevent stored XSS.
- **Anti-Tampering Pricing & Capital Pool Guardrail:**
  - Client-computed principals or repayment figures are never trusted or accepted by `createLoanAction` or `extendLoanAction`.
  - The server recomputes `principal`, `fee`, `repaymentDue`, and `dueDate` from `src/lib/pricing.ts` and verifies `principal <= availableCashToLend` before inserting into Neon PostgreSQL.
- **Atomic State Machine Transitions:**
  - SQL `UPDATE` statements include the expected source status in the `WHERE` clause (e.g. `and(eq(items.id, id), eq(items.status, "ACTIVE"))`), preventing double-repayment or invalid transitions under concurrent clicks.

---

## 5. HTTP Security Headers (`next.config.ts`)
Every response includes:
- `X-Frame-Options: DENY` (anti-clickjacking)
- `X-Content-Type-Options: nosniff` (MIME-sniffing protection)
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- `Content-Security-Policy`: `default-src 'self'`; `frame-ancestors 'none'`; `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`; `img-src 'self' data: blob: https:`.

# Campus Vault & Thrift — Micro-Pawn Lending & Thrift Store MVP

A production-grade MVP web application for a **Campus Micro-Pawn Lending & Thrift Store System** backed by an initial **LKR 20,000** capital pool. Built with Next.js App Router, TypeScript (strict mode), shadcn/ui + Tailwind CSS, Drizzle ORM on Neon Serverless PostgreSQL, `jose` + `bcryptjs` single-admin authentication, Zod validation, and client-side `jsPDF` collateral receipt generation.

---

## Key Features

- **Public Dual-Plan Loan Calculator (`/`):**
  - Interactive Asset Value (`V` >= LKR 500) and Loan Duration (`D` 1–30 days via shadcn `Slider`).
  - Side-by-side **Plan A (Max Cash Today)** and **Plan B (Easy Flat Payback with Dynamic Time-Adjusted LTV)** comparison cards.
  - One-click **"Request via WhatsApp"** (`wa.me`) pre-filled quote message.
- **Privacy-Preserving Public Campus Thrift Storefront (`/`):**
  - Server Component querying **only** `FOR_SALE` items with strict DTO projection (`id`, `loanCode`, `itemName`, `conditionNotes`, `imageData`, `resalePrice`).
  - Zero borrower PII or loan financials exposed to public routes.
- **Hardened Single-Admin Dashboard (`/login` & `/admin`):**
  - `HttpOnly`, `Secure` (production), `SameSite=Strict` JWT session cookie (`jose`) + `bcryptjs` hash + sliding-window login rate limiter.
  - **Capital Pool Guardrail Bar:** Real-time calculation of Available Cash to Lend, Cash Locked in Active Loans, Cash Tied in Unsold Default Stock, and Realized Net Profit. Prevents loan disbursement exceeding available pool cash.
  - **Loan Intake + Instant PDF Receipt (`Sheet` + `jsPDF`):** Client-side JPEG compression (`<= 300KB`), server-side pricing recomputation, Neon DB insert, automatic PDF receipt download with embedded item photo & Forfeiture/Buy-Back Clause, and one-click **"Open Borrower WhatsApp"**.
  - **Lifecycle Manager (`Tabs` + `Table`):**
    - `ACTIVE`: Sorted by nearest `dueDate`, overdue highlighting, **Mark Repaid** (`AlertDialog`), **Extend Loan** (`Dialog` + Updated PDF Addendum), and **Default -> Move to Store** (`Dialog` with editable 75% suggested resale price).
    - `FOR_SALE`: **Mark Sold** (`AlertDialog`) returning resale proceeds to the capital pool.
    - `HISTORY`: Completed `REPAID` and `SOLD` records with realized net profit/loss.

---

## shadcn/ui Component Inventory

All interactive controls, forms, modals, tables, badges, and notifications are built exclusively with shadcn/ui primitives under `src/components/ui/`:
- `button`, `card`, `input`, `label`, `textarea`, `select`, `slider`, `separator`, `badge`
- `tabs`, `dialog`, `alert-dialog`, `sheet`, `table`, `sonner`

To re-install or add components:
```bash
npx shadcn@latest add button card input label textarea select slider separator badge tabs dialog alert-dialog sheet table sonner
```

---

## Local Setup Guide

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Neon Serverless PostgreSQL
1. Create a free project at [neon.tech](https://neon.tech).
2. Copy both connection strings from the Neon dashboard:
   - **Pooled connection string** -> `DATABASE_URL` (used at runtime by `@neondatabase/serverless`)
   - **Direct (unpooled) connection string** -> `DIRECT_URL` (used by `drizzle-kit` for schema migrations)

### 3. Generate Admin Password Hash & Environment File
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Generate a `bcryptjs` password hash (12 rounds):
```bash
npm run hash-password -- "YourStrongAdminPassword123!"
```

Update `.env`:
```env
DATABASE_URL="postgresql://...@ep-pooler.../neondb?sslmode=require"
DIRECT_URL="postgresql://...@ep-direct.../neondb?sslmode=require"
ADMIN_EMAIL="admin@campusvault.lk"
# Escape each $ as \$ in local .env files so Next.js does not expand $2b / $12 (use unescaped $2b$12$... in Vercel dashboard)
ADMIN_PASSWORD_HASH="\$2b\$12\$..."
JWT_SECRET="replace-with-a-random-64-char-hex-or-base64-secret"
NEXT_PUBLIC_ADMIN_WHATSAPP="94771234567"
NEXT_PUBLIC_INITIAL_POOL_LKR="20000"
NEXT_PUBLIC_BRAND_NAME="Campus Vault & Thrift"
```

### 4. Apply Database Migrations
```bash
# Generate SQL migrations (already committed under drizzle/)
npm run db:generate

# Apply migrations to Neon PostgreSQL
npm run db:migrate
# OR push schema directly during prototyping:
npm run db:push
```

### 5. Run Tests, Typecheck & Development Server
```bash
npm run test:run
npx tsc --noEmit
npm run dev
```
Open `http://localhost:3000` for the public calculator & thrift store, and `http://localhost:3000/login` for the admin dashboard.

---

## Vercel Deployment Checklist

- [ ] Set `DATABASE_URL` (pooled Neon URL) and `DIRECT_URL` (unpooled Neon URL) in Vercel Project Settings -> Environment Variables.
- [ ] Set `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, and a cryptographically random `JWT_SECRET` (32+ characters) in Vercel Environment Variables (mark as sensitive).
- [ ] Set `NEXT_PUBLIC_ADMIN_WHATSAPP`, `NEXT_PUBLIC_INITIAL_POOL_LKR=20000`, and `NEXT_PUBLIC_BRAND_NAME`.
- [ ] Run `npm run db:migrate` against the production Neon database before or during release.
- [ ] Confirm `NODE_ENV=production` on Vercel so cookies automatically enforce `Secure` + `HttpOnly` + `SameSite=Strict` and CSP omits `'unsafe-eval'`.
- [ ] Verify HTTP security headers (`X-Frame-Options: DENY`, `Content-Security-Policy`, `Strict-Transport-Security`) on the deployed URL.

---

## Further Documentation

- [System Architecture & Diagrams](docs/ARCHITECTURE.md)
- [Security Architecture & Threat Model](docs/SECURITY.md)
- [Database Schema, Server Actions & Pricing Formulas](docs/API_AND_SCHEMA.md)

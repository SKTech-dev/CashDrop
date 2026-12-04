# Database Schema, Server Actions & Pricing Specification

## 1. PostgreSQL Schema (`src/db/schema.ts`)

Two-table design (`items` + `stored_objects`) with PostgreSQL enums, composite indexes, and a privacy-gated binary object store that seamlessly switches to Neon Object Storage (`OBJECT_STORE_PROVIDER="s3"`) in production.

### Enums
- `item_status`: `'ACTIVE' | 'REPAID' | 'FOR_SALE' | 'SOLD'`
- `plan_type`: `'PLAN_A' | 'PLAN_B'`

### Table: `items`
| Column | SQL Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `serial` | `PRIMARY KEY` | Formatted in UI/PDF as `LN-${1000 + id}` (e.g. `LN-1001`) |
| `status` | `item_status` | `NOT NULL DEFAULT 'ACTIVE'` | Lifecycle state |
| `item_name` | `text` | `NOT NULL` | Collateral item title |
| `condition_notes` | `text` | `NOT NULL` | Physical condition & serial number |
| `image_data` | `text` | `NOT NULL` | Compressed JPEG base64 data URI (`<= 300KB`) or HTTPS URL |
| `estimated_value` | `integer` | `NOT NULL` | Estimated second-hand value `V` (LKR) |
| `plan_type` | `plan_type` | `NOT NULL` | `PLAN_A` or `PLAN_B` |
| `days` | `integer` | `NOT NULL` | Agreed loan duration `D` (1–30 initial, extended via addendum) |
| `due_date` | `timestamptz` | `NOT NULL` | Maturity timestamp |
| `cash_given` | `integer` | `NOT NULL` | Principal `P` disbursed (LKR) |
| `repayment_due` | `integer` | `NOT NULL` | Agreed payback `R = P + F` (LKR) |
| `resale_price` | `integer` | `NULL` | Thrift store price set when moved to `FOR_SALE` |
| `customer_name` | `text` | `NOT NULL` | Borrower full name (admin-only) |
| `student_id` | `text` | `NOT NULL` | University Student ID (admin-only) |
| `whatsapp_number` | `text` | `NOT NULL` | Borrower WhatsApp `947XXXXXXXX` (admin-only) |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | Intake timestamp |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | Last state transition timestamp |

### Indexes
- `items_status_idx` on `(status)`
- `items_due_date_idx` on `(due_date)`
- `items_status_due_date_idx` on `(status, due_date)`

### Table: `stored_objects`
| Column | SQL Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `key` | `text` | `PRIMARY KEY` | `<uuid>.(jpg\|png\|webp)` object key |
| `content_type` | `text` | `NOT NULL` | `image/jpeg`, `image/png`, or `image/webp` |
| `size_bytes` | `integer` | `NOT NULL` | Binary payload size (`<= 350KB`) |
| `data` | `bytea` | `NOT NULL` | Raw binary image bytes (when `OBJECT_STORE_PROVIDER="postgres"`) |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | Upload timestamp |

---

## 2. Server Actions & Object Route (`src/actions/*`, `src/app/api/objects/[key]`)

| Action | File | Auth Required | Input Schema | State Transition |
| :--- | :--- | :--- | :--- | :--- |
| `loginAction` | `src/actions/auth.ts` | Public (Rate-limited) | `loginSchema` | Issues `HttpOnly` JWT cookie |
| `logoutAction` | `src/actions/auth.ts` | Session optional | — | Clears JWT cookie & redirects `/login` |
| `createLoanAction` | `src/actions/loans.ts` | Admin JWT | `createLoanSchema` | `null -> ACTIVE` (checks pool guardrail) |
| `markLoanRepaidAction` | `src/actions/loans.ts` | Admin JWT | `itemIdSchema` | `ACTIVE -> REPAID` |
| `extendLoanAction` | `src/actions/loans.ts` | Admin JWT | `extendLoanSchema` | `ACTIVE -> ACTIVE` (+days, updated `dueDate` & `repaymentDue`) |
| `moveLoanToStoreAction` | `src/actions/loans.ts` | Admin JWT | `moveToStoreSchema` | `ACTIVE -> FOR_SALE` (sets `resalePrice`) |
| `markItemSoldAction` | `src/actions/loans.ts` | Admin JWT | `itemIdSchema` | `FOR_SALE -> SOLD` |

---

## 3. Mathematical Pricing & Capital Pool Formulas (`src/lib/pricing.ts`)

Given Estimated Second-Hand Value $V \ge 2000$ (LKR) and Loan Duration $D \in \{1, \dots, 30\}$ (Days):

### Plan A — Max Cash Today
- **Principal:** $P = \text{round}(V \times 0.55)$
- **Tiered Daily Rate $r_A(D)$:**
  - $1 \le D \le 7 \implies 1.0\%$ ($0.010$)
  - $8 \le D \le 14 \implies 1.2\%$ ($0.012$)
  - $15 \le D \le 30 \implies 1.5\%$ ($0.015$)
- **Service Fee:** $F = \max(100,\ \text{round}(P \times r_A(D) \times D))$
- **Agreed Repayment Due:** $R = P + F$

### Plan B — Easy Flat Payback (Dynamic Time-Adjusted LTV)
- **Adjusted LTV:** $\text{LTV}(D) = \max(0.40,\ 0.60 - 0.005 \times D)$
- **Principal:** $P = \text{round}(V \times \text{LTV}(D))$
- **Service Fee:** $F = \max(100,\ \text{round}(P \times 0.01 \times D))$
- **Agreed Repayment Due:** $R = P + F$

### Loan Extension Formula (`extraDays` $\in \{1, \dots, 30\}$)
- $D_{\text{new}} = D_{\text{current}} + \text{extraDays}$
- $r = r_A(D_{\text{new}})$ for Plan A, or $0.01$ for Plan B
- $F_{\text{new}} = \max(100,\ \text{round}(P \times r \times D_{\text{new}}))$
- $R_{\text{new}} = \max(R_{\text{current}},\ P + F_{\text{new}})$
- $\text{dueDate}_{\text{new}} = \text{dueDate}_{\text{current}} + \text{extraDays} \times 86{,}400{,}000\text{ ms}$

### Capital Pool Guardrail Formula
With initial capital $C_0 = \text{LKR } 20{,}000$ (`NEXT_PUBLIC_INITIAL_POOL_LKR`):
- $\text{Cash Locked Active} = \sum_{\text{ACTIVE}} P$
- $\text{Cash Tied For Sale} = \sum_{\text{FOR\_SALE}} P$
- $\text{Realized Net Profit} = \sum_{\text{REPAID}} (R - P) + \sum_{\text{SOLD}} (\text{resalePrice} - P)$
- $\text{Available Cash to Lend} = C_0 - \text{Cash Locked Active} - \text{Cash Tied For Sale} + \text{Realized Net Profit}$

New loan creation is rejected server-side whenever $P > \text{Available Cash to Lend}$.

# System Architecture & Lifecycle Diagrams

## 1. System Architecture (`flowchart TD`)

```mermaid
flowchart TD
    PublicUser["Public Student / Buyer Browser"] -->|"GET / (Calculator & Thrift Store)"| NextRouter["Next.js App Router (SSR & Server Components)"]
    AdminUser["Admin Operator Browser"] -->|"GET /login, /admin"| Middleware["Edge Middleware (src/middleware.ts)"]

    Middleware -->|"Verify JWT Cookie (jose)"| SessionCheck{"Valid Admin Session?"}
    SessionCheck -->|"No"| LoginPage["/login (shadcn Card + Sonner)"]
    SessionCheck -->|"Yes"| AdminPage["/admin (Protected Dashboard)"]

    LoginPage -->|"loginAction()"| AuthModule["Auth Service (src/lib/auth.ts + bcryptjs + Rate Limiter)"]
    AuthModule -->|"Set HttpOnly SameSite=Strict JWT"| AdminPage

    NextRouter -->|"Public DTO Query (FOR_SALE only)"| PublicQueries["Data Queries (src/db/queries.ts)"]
    NextRouter -->|"Render Public Storefront"| PublicUI["shadcn/ui Layer (Calculator + Thrift Cards)"]
    PublicUI -->|"Request / Buy via wa.me"| WhatsApp["WhatsApp Deep Link"]

    AdminPage -->|"Create / Repay / Extend / Default / Sold"| ServerActions["Server Actions (src/actions/loans.ts)"]
    ServerActions -->|"Verify JWT + Zod Validation"| PricingEngine["Pure Pricing Engine (src/lib/pricing.ts)"]
    ServerActions -->|"Upload JPEG (OBJECT_STORE_PROVIDER)"| ObjectStore["Object Store (src/lib/object-store.ts)"]
    ObjectStore -->|"postgres: stored_objects / s3: Neon Object Storage"| MediaRoute["Privacy-Gated Route (/api/objects/[key])"]
    PricingEngine -->|"Enforce Capital Pool Guardrail"| DrizzleORM["Drizzle ORM + server-only (src/db/index.ts)"]

    PublicQueries -->|"pg (Local) or Neon HTTP"| NeonDB[("PostgreSQL / Neon Serverless")]
    DrizzleORM -->|"pg (Local) or Neon HTTP"| NeonDB
    MediaRoute -->|"FOR_SALE public / ACTIVE admin-only"| NeonDB
    DrizzleKit["Drizzle Kit CLI (DIRECT_URL)"] -->|"SQL Migrations"| NeonDB

    AdminPage -->|"Client Image Compression (<=300KB JPEG)"| PdfGen["jsPDF Receipt & Addendum Generator"]
    PdfGen -->|"Download PDF + Manual Attach"| WhatsApp
```

---

## 2. Loan & Collateral Lifecycle (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : createLoanAction() [Capital Pool Check Passed]

    ACTIVE --> ACTIVE : extendLoanAction() [Add extraDays, Recalculate R, Download Addendum PDF]
    ACTIVE --> REPAID : markLoanRepaidAction() [Full Agreed R Collected, Profit Realized]
    ACTIVE --> FOR_SALE : moveLoanToStoreAction() [Defaulted, Set Resale Price (~75% V)]

    FOR_SALE --> SOLD : markItemSoldAction() [Item Purchased via WhatsApp, Proceeds Return to Pool]

    REPAID --> [*]
    SOLD --> [*]
```

---

## 3. Loan Intake, PDF Receipt & WhatsApp Flow (`sequenceDiagram`)

```mermaid
sequenceDiagram
    autonumber
    actor Borrower as Student Borrower
    actor Admin as Campus Admin
    participant Sheet as Admin New Loan Sheet (shadcn/ui)
    participant Action as createLoanAction (Server Action)
    participant Pricing as Pricing & Pool Engine
    participant DB as Neon PostgreSQL (items)
    participant PDF as jsPDF Generator
    participant WA as WhatsApp (wa.me)

    Borrower->>Admin: Requests cash loan via WhatsApp & brings collateral item
    Admin->>Sheet: Enters Asset Value V, Days D, Plan A/B, Item Details, Photo, Student Info
    Sheet->>Sheet: Compresses item photo client-side (JPEG <= 300KB)
    Admin->>Sheet: Submits New Loan Form
    Sheet->>Action: Invokes createLoanAction(payload)
    Action->>Action: Verifies HttpOnly JWT session & validates payload via Zod
    Action->>Pricing: Recomputes P, F, R, dueDate server-side
    Action->>DB: Queries current items for Available Capital Pool check
    alt Insufficient Capital Pool
        Action-->>Sheet: Returns error (cashGiven > availableCashToLend)
    else Pool Sufficient
        Action->>DB: INSERT INTO items (status='ACTIVE')
        DB-->>Action: Returns persisted item record (id -> LN-10XX)
        Action-->>Sheet: Returns serialized AdminItemDTO
        Sheet->>PDF: generateCollateralReceiptPdf(loan)
        PDF-->>Admin: Downloads Receipt-LN-10XX.pdf
        Sheet-->>Admin: Shows Sonner toast + "Open Borrower WhatsApp" button
        Admin->>WA: Opens wa.me/<borrower_whatsapp> & attaches PDF receipt
    end
```

# EduAtlas — System Architecture & Engineering Guide

**Product Name:** EduAtlas  
**Document:** System Architecture & Monorepo Structure  
**Version:** 1.2.0 (Contract Kit `Lighthouse 1.4.0`)  
**Status:** Implemented & Verified  

---

## 1. System Topology & Monorepo Organization

EduAtlas is engineered as a decoupled Yarn Workspaces monorepo containing a NestJS backend (`@eduatlas/api`) and a React + Vite frontend (`@eduatlas/ui`):

```text
EduAtlas/
├── applications/
│   ├── api/                        # @eduatlas/api — NestJS 10 REST API (Port 4000)
│   │   ├── data/                   # Curated snapshot JSON datasets
│   │   ├── src/
│   │   │   ├── common/
│   │   │   │   ├── contract/       # 6-key ApiEnvelope & buildPaginationMeta
│   │   │   │   ├── filters/        # GlobalHttpExceptionFilter
│   │   │   │   ├── middleware/     # RequestIdMiddleware (X-Request-Id)
│   │   │   │   └── response.interceptor.ts
│   │   │   ├── constants/          # ROLES (ADMIN/MEMBER), APP_META, ERROR_CODES, default seed users
│   │   │   ├── database/           # Neon PG 17 config, models, migrations (001-003), seeders & CLI scripts
│   │   │   ├── health/             # Health check endpoint (/api/v1/health)
│   │   │   ├── observability/      # /version, /public, /monitoring (ADMIN), /activities (ADMIN)
│   │   │   ├── modules/            # Auth (JWT + RBAC) & 11 education domain modules
│   │   │   ├── app.module.ts
│   │   │   └── main.ts             # Bootstrap entrypoint (port 4000)
│   │   ├── tests/                  # PostgreSQL Contract Kit E2E suite
│   │   ├── tsconfig.build.json
│   │   └── package.json
│   └── ui/                         # @eduatlas/ui — React 18 + Vite 6 SPA (Port 5173)
│       ├── src/
│       │   ├── app/                # AppProviders (QueryClientProvider)
│       │   ├── routes/             # createBrowserRouter (17 routes)
│       │   ├── services/           # Centralized Axios client (api.ts), auth, observability & domain services
│       │   ├── types/              # TypeScript API envelope & contract types
│       │   ├── styles/             # Tailwind CSS v4 @theme tokens (tokens.css)
│       │   ├── components/         # AppShell, Sidebar, PageHeader, reusable cards
│       │   ├── features/           # 17 interactive dashboard feature modules
│       │   ├── pages/              # Route page entrypoints
│       │   ├── hooks/              # TanStack Query custom hooks
│       │   ├── helpers/            # Formatters & export helpers
│       │   ├── constants/          # Offline fallback snapshots
│       │   ├── index.css           # Imports tailwindcss & styles/tokens.css
│       │   └── main.tsx            # Frontend bootstrap (port 5173)
│       ├── tests/                  # Contract & router Vitest suites
│       └── package.json
├── data/                           # Medallion Data Platform & Python pipelines
├── docs/                           # Technical documentation & visual assets
├── docker-compose.yml              # PostgreSQL 17 + API + UI containers
├── package.json                    # Root monorepo workspace definition
├── .yarnrc                         # Yarn registry & timeout configuration
└── yarn.lock                       # Yarn lockfile
```

---

## 2. High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph Client["Client Tier (Browser)"]
        UI["EduAtlas SPA (React 18 + Vite 6)"]
        TC["TanStack Query v5 (Client Cache: 5 min TTL)"]
        Router["React Router v6 (src/routes — 17 Routes)"]
        Services["Axios Client (src/services/api.ts + Offline Fallback)"]
        Viz["Visualization Engines: Recharts, ECharts, Leaflet, MapLibre, Flow"]
        UI --> Router
        Router --> Viz
        Viz --> TC
        TC --> Services
    end

    subgraph Server["Application Tier (NestJS 10)"]
        ReqId["RequestIdMiddleware (X-Request-Id)"]
        API["REST API Router (/api/v1)"]
        Interceptor["ResponseTransformInterceptor (6-Key Envelope)"]
        Filter["GlobalHttpExceptionFilter (6-Key Error Envelope)"]
        Modules["Auth + Observability + 11 Education Modules"]
        Swagger["OpenAPI Swagger (/api/docs)"]
        ReqId --> API
        API --> Interceptor
        Interceptor --> Modules
        Modules -.-> Filter
        API -.-> Swagger
    end

    subgraph DataTier["Data Tier"]
        DB[("PostgreSQL 17 / Neon (4 Schemas, 16 Tables)")]
        Snapshots[("Versioned Migrations & Idempotent Seeders")]
        Modules --> DB
        Snapshots --> DB
    end

    Services <== "HTTP / JSON REST (6-Key Contract)" ==> ReqId
```

---

## 3. Backend Architecture (`applications/api`)

The backend runs on **Node.js (v20+/v24+)** using **NestJS 10** with Express and TypeScript 5.7.

### 3.1 Core Principles
* **Modular Domain Structure:** Each domain entity (`auth`, `snapshots`, `overview`, `schools`, `universities`, `students`, `teachers`, `geography`, `analytics`, `calendar`, `reports`, `cards`) is self-contained under `applications/api/src/modules/`, alongside `health/` and `observability/`.
* **Request Correlation:** `RequestIdMiddleware` (`applications/api/src/common/middleware/request-id.middleware.ts`) propagates or generates a UUID `requestId` and echoes it via the `X-Request-Id` response header.
* **Standard 6-Key Response Envelope:** All outgoing HTTP responses pass through `ResponseTransformInterceptor` (`applications/api/src/common/response.interceptor.ts`), returning:
  ```json
  {
    "success": true,
    "message": "Request processed successfully",
    "data": {},
    "meta": {
      "snapshotId": "snp-2026-10-20",
      "snapshotDate": "2026-10-20T00:00:00.000Z",
      "period": "2026",
      "source": "EduAtlas Demo Dataset",
      "isDemoData": true,
      "pagination": {
        "page": 1,
        "limit": 20,
        "total": 300,
        "totalPages": 15,
        "hasNextPage": true,
        "hasPrevPage": false
      }
    },
    "error": null,
    "requestId": "uuid"
  }
  ```
* **Global Exception Filter:** `GlobalHttpExceptionFilter` (`applications/api/src/common/filters/http-exception.filter.ts`) formats all errors uniformly into `{ success: false, message, data: null, meta: null, error: { code, details }, requestId }`.
* **Authentication & RBAC:** All analytics endpoints remain publicly accessible; `JwtAuthGuard` and `RolesGuard` protect `/api/v1/auth/me`, `/api/v1/auth/logout`, and `ADMIN`-only observability routes (`/api/v1/monitoring`, `/api/v1/activities`).

### 3.2 Database Access & ORM
* **ORM:** Sequelize 6 with `sequelize-typescript` decorators across 4 PostgreSQL schemas (`directory`, `academic`, `analytics`, `system`).
* **Database Engine:** PostgreSQL 17 (local or **Neon** via `DATABASE_URL` / `DIRECT_URL` with automatic SSL and `CREATE DATABASE` auto-skip on `*.neon.tech`).
* **Migrations & Seeding:** Versioned migrations (`001-domain-schemas`, `002-card-data`, `003-system-users`) and transactional idempotent seeders (`education-demo`, `card-demo`, `users-seed`).

---

## 4. Frontend Architecture (`applications/ui`)

### 4.1 Application Shell & Routing
* **Routing:** Centralized in `applications/ui/src/routes/index.tsx` using `createBrowserRouter` with 17 dashboard routes inside `AppShell`.
* **AppShell:** Floating Atlas Navy sidebar (4 categorized sections), unified `PageHeader`, responsive content area, and floating Knowledge Teal export button.

### 4.2 State Management & Network Layer
* **TanStack Query v5:** Handles server data caching (5-minute stale time), loading, and error states.
* **Centralized Axios Client:** Located exclusively in `applications/ui/src/services/api.ts` (never in `src/lib/`), providing `ApiError`, `unwrapItem`, `unwrapList`, `unwrapPage`, Bearer token injection, automatic refresh retry on `401`, and graceful offline fallback to `src/constants/`.
* **TypeScript Contracts:** Shared envelope, pagination, auth, and observability interfaces live in `applications/ui/src/types/api.ts`.

### 4.3 Design Tokens & Styling
Tailwind CSS v4 with custom `@theme` tokens extracted into `applications/ui/src/styles/tokens.css` (imported by `applications/ui/src/index.css`):
* Primary Brand: `--color-atlas-navy: #153B66`
* Primary Accent: `--color-knowledge-teal: #25A9A1`
* Secondary Accent: `--color-sky-cyan: #8ED8E4`
* Highlight Gold: `--color-discovery-gold: #FFC857`
* Background: `--color-background: #F5F8FC`
* Card Surface: `--color-surface: #FFFFFF`
* Text Foreground: `--color-foreground: #172B4D`

---

## 5. Data Flow & Snapshot Pipeline

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Browser
    participant FE as React Frontend (TanStack Query + services/api.ts)
    participant BE as NestJS API (/api/v1)
    participant DB as PostgreSQL 17 / Neon

    User->>FE: Navigate to Dashboard Page (e.g. /overview)
    FE->>FE: Check TanStack Query Cache
    alt Cache Hit (< 5 min old)
        FE-->>User: Render Cached Metrics Instantly
    else Cache Miss / Expired
        FE->>BE: GET /api/v1/education/overview?period=2026
        BE->>DB: Query Aggregated Metrics & Snapshot
        DB-->>BE: Return Rows & Indicators
        BE->>BE: Wrap in 6-Key Envelope + X-Request-Id
        BE-->>FE: HTTP 200 OK with JSON Envelope
        FE->>FE: unwrapItem() & Update Query Cache
        FE-->>User: Render Charts, Maps, Cards, & Tables
    end
```

---

## 6. Export Pipeline

EduAtlas supports client-side data exports that respect active page filters:
* **Excel (.xlsx):** Generated using `ExcelJS`.
* **PDF (.pdf):** Generated using `jsPDF` + `jspdf-autotable`.
* **CSV:** Generated using standard browser blob downloads from TanStack Table views.

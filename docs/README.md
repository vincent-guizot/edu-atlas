# EduAtlas Documentation Portal

**Welcome to the official EduAtlas technical documentation.**  
EduAtlas is an education intelligence and data exploration platform tailored for Indonesian educational analytics, aligned with **Contract Kit (`Lighthouse 1.4.0`)**.

---

## 1. Documentation Index

The documentation in this directory provides a complete, authoritative reference for the architecture, data modeling, API contracts, design system, and product requirements:

| Document | Description |
|---|---|
| [**Portal Data & Analytics Platform**](data/README.md) | Panduan komprehensif arsitektur data lake, pipeline ETL, feature store ML, dan kamus data. |
| [**Data Pipeline & ETL Specification**](data/data-pipeline.md) | Detail teknis ingestion, transformasi star-schema, pemodelan ML, dan sinkronisasi ke aplikasi. |
| [**Kamus Data (Data Dictionary)**](data/data-dictionary.md) | Definisi entitas tabel, kolom, tipe data, dan rentang nilai valid dari raw hingga analytics mart. |
| [**Data Lineage & Silsilah Data**](data/data-lineage.md) | Diagram alur transformasi data mentah ke data warehouse dan feature store ML. |
| [**QA Endpoint per Page dan Card**](page-card-qa.md) | Katalog 12 menu dasar, endpoint per card, filter, kontrak respons 6-key, dan collection Postman. |
| [**Lima Tabel Kartu Informasi**](card-data-tables.md) | Sumber data, impor, program kegiatan, kemitraan, definisi laporan, dan API kartu. |
| [**Pemetaan Data per Menu dan Kartu**](page-data-map.md) | Jumlah schema/tabel (4 schema, 16 tabel), sumber setiap kartu, migration dan seeder lokal/Neon. |
| [**Product Requirements Document (PRD)**](product-requirements.md) | Full master specification, product vision, non-functional requirements, detailed breakdown of all 17 dashboard pages, and acceptance criteria. |
| [**System Architecture & Engineering Guide**](architecture.md) | Monorepo topology (`applications/api` & `applications/ui`), Mermaid diagrams, NestJS backend design, React frontend structure, and export pipelines. |
| [**Design System v1.0**](design-system.md) | Official visual identity standards: brand colors, typography (Plus Jakarta Sans & Inter), spacing scale, layout tokens, and reusable UI components. |
| [**REST API Contracts Specification**](api-contracts.md) | Comprehensive API endpoints, 6-key Contract Kit envelope, Auth & Observability endpoints, pagination metadata, and Swagger UI reference. |
| [**Database Schema & Entity Models**](database-schema.md) | PostgreSQL 17 / Neon relational database architecture (4 schemas, 16 tables), Sequelize TypeScript entity models, and Mermaid ER diagram. |

---

## 2. Platform Architecture At a Glance

```text
EduAtlas/
├── applications/
│   ├── api/                        # @eduatlas/api — NestJS 10 REST API (Port 4000)
│   │   ├── data/                   # Snapshot JSON datasets
│   │   ├── src/
│   │   │   ├── common/             # 6-key contract, ResponseTransformInterceptor, RequestIdMiddleware, GlobalHttpExceptionFilter
│   │   │   ├── constants/          # ROLES, APP_META, ERROR_CODES, default seed users
│   │   │   ├── database/           # Neon PG 17 config, models, versioned migrations (001-003), seeders & CLI scripts
│   │   │   ├── health/             # Health check endpoint (/api/v1/health)
│   │   │   ├── observability/      # /version, /public, /monitoring (ADMIN), /activities (ADMIN)
│   │   │   ├── modules/            # Auth (JWT + RBAC) + 11 education analytics modules
│   │   │   └── main.ts             # Bootstrap entrypoint
│   │   ├── tests/                  # PostgreSQL Contract Kit E2E suite
│   │   └── package.json
│   └── ui/                         # @eduatlas/ui — React 18 + Vite 6 SPA (Port 5173)
│       ├── src/
│       │   ├── app/                # AppProviders (QueryClientProvider)
│       │   ├── routes/             # createBrowserRouter (17 routes)
│       │   ├── services/           # Centralized Axios client (api.ts), envelope helpers, & domain services
│       │   ├── types/              # TypeScript API & domain interfaces
│       │   ├── styles/             # Tailwind CSS v4 design tokens (tokens.css)
│       │   ├── helpers/            # Formatting (id-ID) & export utilities
│       │   ├── hooks/              # Custom React Query hooks
│       │   ├── constants/          # Complete snapshot fallback datasets
│       │   ├── pages/              # 17 interactive dashboard pages
│       │   ├── components/         # AppShell, Sidebar, Topbar, reusable cards & views
│       │   ├── features/           # Deep domain charts, maps, tables, flows
│       │   └── main.tsx            # Frontend bootstrap
│       ├── tests/                  # Contract & router Vitest tests
│       └── package.json
├── data/                           # Unified Data Platform (DE, DA, DS)
│   ├── 01_raw/                     # Immutable raw snapshot files
│   ├── 02_interim/                 # Cleaned & normalized intermediate datasets
│   ├── 03_processed/               # Star-schema tables (dim_regions, dim_schools, fact_*)
│   ├── 04_features/                # Machine learning feature store & K-Means clusters
│   ├── 05_analytics/               # Analytics mart (overview KPI, 3T disparity, budget, forecasting, policy briefs)
│   ├── metadata/                   # Data dictionary, lineage, and validation contracts
│   └── pipelines/                  # Automation scripts (ETL, featurization, and app sync)
├── docs/                           # Technical documentation portal
│   ├── assets/                     # Brand Identity & 12+ Dashboard screenshots
│   ├── data/                       # Data engineering & analytics documentation portal
│   ├── postman/                    # Postman collection & page/card endpoint matrix
│   ├── openapi.json                # OpenAPI 3.0 REST API specification
│   └── *.md                        # Technical specifications
├── docker-compose.yml              # PostgreSQL 17 + API + UI containers
├── package.json                    # Root Yarn Workspaces (`applications/*`)
├── .yarnrc                         # Yarn registry & timeout configuration
└── yarn.lock                       # Yarn lockfile
```

---

## 3. The 17 Dashboard Pages (4 Logical Categories)

### A. Ringkasan & Visualisasi (Overview & Visuals)
1. **Overview Dashboard** (`/overview`) — Executive KPI summary, enrollment trends, level distributions, and top regional performance.
2. **Chart Playground** (`/visualizations`) — Interactive Recharts playground (Line, Grouped Bar, Stacked Area, Pie, Donut).
3. **Advanced Visualization** (`/visualizations/advanced`) — Apache ECharts visualizations (6-dimension Radar, Treemap, Sankey diagram, Gauge).

### B. Peta & Direktori (Maps & Directories)
4. **Interactive Maps** (`/maps`) — Leaflet geospatial pin mapping for schools and universities across Indonesia.
5. **Advanced Maps** (`/maps/advanced`) — MapLibre GL vector map with data-driven thematic styling.
6. **Data Table Explorer** (`/data-explorer`) — TanStack Table with multi-column search, sorting, filtering, and CSV export.
7. **Advanced Data Grid** (`/data-grid`) — Master-detail university grid with expandable study program sub-grids.
8. **Flow & Network** (`/flow`) — `@xyflow/react` hierarchical network diagram illustrating governance and institutional pipelines.

### C. Analitik Lanjut & Kebijakan (Executive Analytics & Policy)
9. **Simulator Proyeksi Kebijakan 'What-If'** (`/simulator`) — Interactive multi-variable demographic forecaster for teacher retirement, PPPK quotas, and student growth (2026–2030).
10. **Policy Brief & Research Studio** (`/policy-brief`) — Standardized Bappenas/Kemendikbud policy memorandum builder with automatic snapshot evidence pulling and PDF export.
11. **Studio Disparitas & Intervensi 3T** (`/equity-studio`) — Regional educational disparity studio featuring K-Means (K=3) clusters, 5-Pillar SPM radar benchmarks, and a directory of 514 regencies/cities.
12. **Transparansi & Efisiensi Anggaran** (`/budget-analytics`) — 20% mandatory spending analytics, spending per student metrics, and fiscal efficiency vs IPM quadrants across 38 provinces.
13. **Komparator Institusi Head-to-Head** (`/comparator`) — Side-by-side comparative matrix and spider radar charts for 2–4 schools (K-12) or universities.

### D. Operasional & Sistem (Operational & System)
14. **Calendar & Scheduling** (`/calendar`) — FullCalendar academic milestones, examinations, and holiday schedules.
15. **Timeline & Gantt** (`/timeline`) — Interactive quarterly roadmap and educational reform project progress.
16. **API & Data Status** (`/data-status`) — Backend diagnostic console, snapshot provenance inspector, and manual refetch controls.
17. **Reports & Export Studio** (`/reports`) — Executive narrative reports with one-click Excel (`.xlsx`) and PDF (`.pdf`) export generators.

---

## 4. Design System Highlights (v1.0)

* **Brand Colors:**
  * **Atlas Navy (`#153B66`):** Primary brand, headings, navigation.
  * **Knowledge Teal (`#25A9A1`):** Primary accent, active states, actions.
  * **Sky Cyan (`#8ED8E4`):** Supporting charts, highlights.
  * **Discovery Gold (`#FFC857`):** Secondary highlights, chart series.
* **Design Tokens:** Centralized in `applications/ui/src/styles/tokens.css` and imported by `applications/ui/src/index.css`.
* **Localization:** Indonesian formatting (`id-ID`) for all numbers, currencies, dates, and times.

---

## 5. Technology Stack Summary

| Layer | Technologies |
|---|---|
| **Backend** | NestJS 10, TypeScript 5.7, Express, PostgreSQL 17 (Neon-ready), Sequelize 6 (`sequelize-typescript`), Swagger OpenAPI, JWT + bcryptjs, Terminus, Throttler |
| **Frontend** | React 18, TypeScript 5.7, Vite 6, Tailwind CSS v4, Lucide React, TanStack Query v5, TanStack Table v8, React Router v6, Axios |
| **Data Viz** | Recharts, Apache ECharts, Leaflet, MapLibre GL, FullCalendar, @xyflow/react |
| **Exports** | ExcelJS (multi-sheet spreadsheets), jsPDF (executive print briefs) |
| **Testing** | Jest + Supertest (API unit, PostgreSQL integration, Contract Kit E2E), Vitest + Testing Library (UI) |

<p align="center">
  <img src="docs/assets/brands/EduAtlas_%20Education%20Through%20Data.png" alt="EduAtlas — Explore Education Through Data" width="100%" />
</p>

# EduAtlas — Education Intelligence & Data Visualization Platform

**Version:** 1.2.0  
**Contract Standard:** Contract Kit (`Lighthouse 1.4.0`)  
**Tagline:** Explore Education Through Data.  
**Domain:** Indonesia Education Statistics & Analytics  
**Swagger API Spec:** `http://localhost:4000/api/docs`, `http://localhost:4000/api/docs.json`, & [`docs/openapi.json`](docs/openapi.json)

EduAtlas adalah platform visualisasi data dan kecerdasan analitik pendidikan di Indonesia yang menyajikan snapshot data statistik sekolah, siswa, guru, universitas, mahasiswa, disparitas 3T, anggaran pendidikan, dan proyeksi kebijakan secara interaktif.

---

## 1. Arsitektur Proyek Monorepo

```text
EduAtlas/
├── applications/
│   ├── api/                        # @eduatlas/api — NestJS 10 + Sequelize-TS + PostgreSQL 17 (Port 4000)
│   │   ├── data/                   # Data Snapshots JSON (overview, schools, universities, expansion, dsb)
│   │   ├── src/
│   │   │   ├── common/             # 6-key contract, ResponseTransformInterceptor, RequestIdMiddleware, GlobalHttpExceptionFilter
│   │   │   ├── constants/          # ROLES (ADMIN/MEMBER), APP_META, ERROR_CODES, default seed users
│   │   │   ├── database/           # Neon PG 17 config, 4-schema models, versioned migrations (001-003), seeders & CLI scripts
│   │   │   ├── health/             # Health check endpoint (/api/v1/health)
│   │   │   ├── observability/      # /version, /public, serta /monitoring & /activities (ADMIN only)
│   │   │   ├── modules/            # Auth (JWT + RBAC) & 11 Modul Analitik Pendidikan
│   │   │   ├── app.module.ts
│   │   │   └── main.ts
│   │   ├── tests/                  # PostgreSQL Contract Kit E2E test suite
│   │   ├── .env.example            # Neon PG 17, JWT, & placeholder variabel AI
│   │   ├── tsconfig.build.json     # Build NestJS bersih ke dist/main.js
│   │   └── package.json
│   └── ui/                         # @eduatlas/ui — React 18 + Vite 6 + Tailwind CSS v4 + TanStack Query v5 (Port 5173)
│       ├── public/                 # Aset brand & regencies_514.json
│       ├── src/
│       │   ├── app/                # AppProviders (QueryClientProvider)
│       │   ├── routes/             # React Router v6 (createBrowserRouter — 17 halaman)
│       │   ├── services/           # Axios client (api.ts), 6-key unwrap helpers, auth/observability & domain services
│       │   ├── types/              # Kontrak TypeScript (ApiEnvelope, PaginationMeta, Auth, Monitoring)
│       │   ├── styles/             # Tailwind CSS v4 design tokens (tokens.css)
│       │   ├── constants/          # Data Snapshot Fallback Constants
│       │   ├── hooks/              # Custom React Query hooks
│       │   ├── helpers/            # Formatters (id-ID) & Export utilities (ExcelJS, jsPDF, CSV)
│       │   ├── components/         # AppShell, Sidebar, Topbar, Reusable Cards & States
│       │   ├── features/           # Implementasi visualisasi & analitik per fitur
│       │   ├── pages/              # Entry wrappers 17 halaman dashboard
│       │   └── main.tsx
│       ├── tests/                  # Contract & router Vitest suites
│       ├── .env.example
│       └── package.json
├── data/                           # Unified Data Platform (DE, DA, DS — Medallion Architecture)
│   ├── 01_raw/                     # Data mentah orisinal snapshot (Kemdikbud, BPS, PDDikti)
│   ├── 02_interim/                 # Data hasil pembersihan awal & standarisasi teks
│   ├── 03_processed/               # Star-Schema Data Warehouse (dim_regions, dim_schools, fact_*)
│   ├── 04_features/                # Feature store ML, normalisasi, dan klaster K-Means (K=3)
│   ├── 05_analytics/               # Analytics mart agregat KPI, disparitas 3T, anggaran, proyeksi, & policy briefs
│   ├── metadata/                   # Kamus data, data lineage, dan kontrak validasi
│   └── pipelines/                  # Skrip otomatisasi ETL & sinkronisasi ke applications/api & applications/ui
├── docs/                           # Portal Dokumentasi Teknis & Spesifikasi
│   ├── assets/                     # Brand Identity & 12+ Screenshots Dashboard
│   ├── data/                       # Dokumentasi Data Engineering, Analytics, & Data Science
│   ├── postman/                    # Postman collection & matriks endpoint per page/card
│   ├── README.md                   # Indeks Dokumentasi
│   ├── product-requirements.md     # Product Requirements Document (PRD)
│   ├── architecture.md             # Arsitektur Sistem & Monorepo
│   ├── design-system.md            # EduAtlas Design System v1.0
│   ├── api-contracts.md            # Spesifikasi REST API 6-Key Envelope & Swagger
│   ├── database-schema.md          # Skema PostgreSQL 17 (4 Schema, 16 Tabel) & ERD
│   ├── page-data-map.md            # Pemetaan tabel per menu & panduan migration/seeder
│   ├── page-card-qa.md             # Panduan QA endpoint per page & card
│   ├── card-data-tables.md         # Spesifikasi 5 tabel kartu operasional
│   └── openapi.json                # Spesifikasi OpenAPI 3.0 REST API
├── docker-compose.yml              # PostgreSQL 17 + API + UI (Nginx)
├── package.json                    # Root Yarn Workspaces (`applications/*`)
├── .yarnrc                         # Konfigurasi registry Yarn
└── yarn.lock                       # File lock Yarn
```

---

## 2. 17 Halaman EduAtlas yang Diimplementasikan

### A. Ringkasan & Visualisasi
1. **Overview Dashboard** (`/overview`): Metrik KPI nasional, tren pendaftaran, distribusi jenjang, dan ranking mutu provinsi.
2. **Chart Playground** (`/visualizations`): Eksplorasi Recharts dinamis (Line, Bar, Area, Pie, Donut).
3. **Advanced Visualization** (`/visualizations/advanced`): Apache ECharts (Radar Benchmark 6 dimensi, Treemap sebaran, Sankey alur siswa, Gauge indeks nasional).

### B. Peta & Direktori
4. **Interactive Maps** (`/maps`): Peta Leaflet dengan custom pin marker institusi sekolah & universitas se-Indonesia beserta pop-up detail.
5. **Advanced Maps** (`/maps/advanced`): MapLibre GL Vector map dengan data-driven scaling ukuran lingkaran dan gradasi mutu wilayah.
6. **Data Table** (`/data-explorer`): TanStack Table dengan pencarian multi-kolom, sorting, filter jenjang/status, paginasi, dan ekspor CSV.
7. **Advanced Data Grid** (`/data-grid`): Grid perguruan tinggi berkinerja tinggi dengan sub-grid hierarki program studi dan rasio dosen-mahasiswa.
8. **Flow & Network** (`/flow`): Diagram alur interaktif `@xyflow/react` yang memvisualisasikan hierarki regulator, jenjang sekolah, hingga perguruan tinggi dan dunia industri.

### C. Analitik Lanjut & Kebijakan
9. **Simulator Proyeksi Kebijakan 'What-If'** (`/simulator`): Simulasi interaktif multivariat pensiun guru, rekrutmen PPPK, pertambahan siswa, dan proyeksi fiskal 2026–2030.
10. **Policy Brief & Research Studio** (`/policy-brief`): Pusat perumusan memorandum kebijakan formal Bappenas/Kemendikbud dengan bukti data otomatis dan generator memo PDF.
11. **Studio Disparitas & Intervensi 3T** (`/equity-studio`): Eksplorasi klaster K-Means (K=3), radar 5 pilar SPM, serta direktori lengkap 514 Kabupaten/Kota se-Indonesia.
12. **Transparansi & Efisiensi Anggaran** (`/budget-analytics`): Analisis mandatory spending 20%, belanja per siswa, dan scatter plot efisiensi fiskal daerah vs IPM.
13. **Komparator Institusi Head-to-Head** (`/comparator`): Matriks perbandingan berdampingan 2–4 sekolah (K-12) atau perguruan tinggi dengan radar mutu dan delta selisih metrik.

### D. Operasional & Sistem
14. **Calendar & Scheduling** (`/calendar`): FullCalendar agenda akademik nasional (PTS, PAS, UTBK-SNBT, Libur Semester) dengan modal detail event.
15. **Timeline & Gantt** (`/timeline`): Kronologi perjalanan agenda pendidikan tahun 2026 per kuartal dengan penanda durasi dan status capaian.
16. **API & Data Status** (`/data-status`): Monitor kesehatan endpoint REST API, latensi server, metadata snapshot, dan kontrol sinkronisasi ulang.
17. **Reports & Export** (`/reports`): Ringkasan eksekutif laporan pendidikan dengan generator ekspor Excel (`.xlsx`) dan dokumen cetak PDF (`.pdf`).

---

## 3. Kontrak Respons API, Auth, & Snapshot Resilience

1. **Standard 6-Key Envelope:** Seluruh respons API menggunakan amplop standar Contract Kit `{ success, message, data, meta, error, requestId }` lengkap dengan header `X-Request-Id` dan `meta.pagination` (`page`, `limit`, `total`, `totalPages`, `hasNextPage`, `hasPrevPage`).
2. **Akses Publik + Admin Observability:** Seluruh 17 dashboard analitik dan endpoint `/api/v1/education/*`, `/health`, `/version`, `/public` dapat diakses secara publik tanpa login. Endpoint operasional `/api/v1/monitoring` dan `/api/v1/activities` dilindungi JWT Bearer Auth khusus role `ADMIN` (`/api/v1/auth/login`, `/refresh`, `/logout`, `/me`).
3. **Offline Constants Fallback:** Apabila server API tidak aktif (offline) atau `VITE_API_URL` kosong, frontend otomatis beralih ke konstanta snapshot di `applications/ui/src/constants/` agar seluruh visualisasi tetap interaktif tanpa error.

### Default Seed Users (`system.users`)
Semua akun default di-seed secara idempoten melalui `yarn db:seed` dengan password `123` (di-hash `bcryptjs`):

| Email | Role | Keterangan |
|---|---|---|
| `vincent@owner.com` | `ADMIN` | Owner / Full Observability |
| `admin@mail.com` | `ADMIN` | Administrator |
| `tests@mail.com` | `ADMIN` | QA & E2E Test Admin |
| `dino@mail.com` | `MEMBER` | Researcher (Read-only member) |
| `dina@mail.com` | `MEMBER` | Analyst (Read-only member) |

---

## 4. Cara Menjalankan Aplikasi & Pengujian

### A. Prasyarat
* Node.js v20+ atau v24+
* PostgreSQL 17 lokal di **`localhost:1000`** (Docker mapping `1000:5432`, antar-container `db:5432`) atau **Neon PostgreSQL 17** via `DATABASE_URL` & `DIRECT_URL`
* Yarn v1.22+

### B. Konfigurasi Environment
Salin berkas contoh environment sebelum menjalankan secara lokal:
```bash
cp applications/api/.env.example applications/api/.env
cp applications/ui/.env.example applications/ui/.env
```
> Default lokal menggunakan `postgresql://postgres:admin@localhost:1000/eduatlas_db` (port **`1000`**). Untuk **Neon PostgreSQL 17**, cukup isi `DATABASE_URL` dan `DIRECT_URL` (`*.neon.tech?sslmode=require`). SSL akan aktif otomatis dan `db:create` otomatis dilewati.

### C. Setup Database & Migrasi
```bash
yarn db:setup          # create + migrate + seed sekaligus
yarn db:create         # membuat database lokal (auto-skip pada Neon)
yarn db:migrate        # menerapkan migrasi berversi (001, 002, 003)
yarn db:seed           # mengisi snapshot demo + 5 default users (idempoten)
yarn db:reset          # rebuild schema & re-seed bersih (non-production)
```

### D. Menjalankan Aplikasi (Development & Production)
```bash
# Development (dari root monorepo)
yarn dev:api           # http://localhost:4000/api/v1 (Swagger: http://localhost:4000/api/docs)
yarn dev:ui            # http://localhost:5173

# Build & Typecheck
yarn typecheck
yarn build
```

### E. Menjalankan Seluruh Pengujian (Testing)
```bash
yarn test              # Menjalankan Jest (API) + Vitest (UI)
yarn test:api          # Unit + Contract Kit E2E API
yarn test:ui           # Unit + Contract + Component UI

# Menjalankan integrasi PostgreSQL penuh (termasuk migration & owned-seed test):
DB_INTEGRATION_TEST=true yarn test:api
```

---

## 5. Arsitektur Data Platform & Pipeline (`data/`)

EduAtlas mengadopsi struktur repositori data berlapis (*Medallion Architecture*) yang dikelola bersama oleh **Data Engineer**, **Data Analyst**, dan **Data Science**:

1. **Ingestion (`01_raw/`):** Data mentah BPS, Kemendikbud (Dapodik), dan PDDikti.
2. **Transformasi & Dimensi (`02_interim/` & `03_processed/`):** Pembersihan teks dan Star Schema (`dim_regions`, `dim_schools`, `fact_school_academics`, `fact_universities`).
3. **Machine Learning (`04_features/`):** Feature store terskala, split 80:20, dan clustering disparitas K-Means ($K=3$).
4. **Analytics Mart (`05_analytics/`):** Agregasi KPI nasional, disparitas 3T (514 kab/kota), efisiensi anggaran, proyeksi 2026–2030, dan policy briefs.

```bash
python data/pipelines/run_all_pipelines.py        # Jalankan seluruh ETL & analitik
python data/pipelines/sync_to_application.py      # Sinkronisasi ke applications/api & applications/ui
python data/pipelines/sync_expansion_to_app.py    # Sinkronisasi dataset 5 fitur eksekutif
python data/pipelines/generate_openapi_spec.py    # Perbarui docs/openapi.json
```

Panduan lengkap tersedia di portal dokumentasi: [**docs/README.md**](docs/README.md) dan [**docs/data/README.md**](docs/data/README.md).

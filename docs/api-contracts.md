# EduAtlas — REST API Contracts Specification

**Base URL:** `http://localhost:4000/api/v1`  
**Swagger UI:** `http://localhost:4000/api/docs`  
**Swagger OpenAPI Spec:** [`docs/openapi.json`](openapi.json)  
**Document Version:** 1.2.0 (Contract Kit `Lighthouse 1.4.0`)  
**Snapshot Version:** `snp-2026-11-22` (Curated Data Lake Sync)  
**Status:** Implemented & Verified  

---

## 1. Response Envelope Standard (6-Key Contract)

Every HTTP response emitted by `@eduatlas/api` is standardized by `RequestIdMiddleware`, `ResponseTransformInterceptor`, and `GlobalHttpExceptionFilter`, and includes the `X-Request-Id` header.

### Success Response Envelope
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
  "requestId": "9c3f1f6a-8c2d-4c87-a088-58cb85a31099"
}
```

### Error Response Envelope
```json
{
  "success": false,
  "message": "School with ID invalid-id not found",
  "data": null,
  "meta": null,
  "error": {
    "code": "NOT_FOUND"
  },
  "requestId": "9c3f1f6a-8c2d-4c87-a088-58cb85a31099"
}
```

Standard error codes: `VALIDATION_ERROR`, `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `TOO_MANY_REQUESTS`, `NOT_IMPLEMENTED`, `INTERNAL_SERVER_ERROR`.

---

## 2. API Endpoints by Module

### 2.1 Authentication Module (`/auth`)
All public education analytics endpoints remain open without authentication. JWT authentication protects admin observability and session endpoints:
* **`POST /api/v1/auth/login`** — Authenticate with `{ email, password }`; returns `{ user, tokens: { accessToken, refreshToken } }`.
* **`POST /api/v1/auth/refresh`** — Rotate access & refresh tokens with `{ refreshToken }`.
* **`POST /api/v1/auth/logout`** *(Bearer JWT)* — Revoke active refresh token session (`data: null`).
* **`GET /api/v1/auth/me`** *(Bearer JWT)* — Retrieve current authenticated user profile.

---

### 2.2 Health & Observability (`/health`, `/version`, `/public`, `/monitoring`, `/activities`)
* **`GET /api/v1/health`** *(Public)* — Service health check and uptime status.
* **`GET /api/v1/version`** *(Public)* — Service name, semantic version (`1.2.0`), runtime environment, and Node.js version.
* **`GET /api/v1/public`** *(Public)* — Public platform metadata, auth mode, and discoverable endpoints.
* **`GET /api/v1/monitoring`** *(Bearer JWT — `ADMIN` only)* — Database connectivity, live table counts (`users`, `regions`, `schools`, `universities`, `activityLogs`), uptime, and memory usage.
* **`GET /api/v1/activities`** *(Bearer JWT — `ADMIN` only)* — Paginated audit log (`page`, `limit`) from `system.activity_logs` with `meta.pagination`.

---

### 2.3 Snapshots Module (`/education/snapshots`)
* **`GET /api/v1/education/snapshots`** — List all historical snapshots.
* **`GET /api/v1/education/snapshots/latest`** — Retrieve the latest active data snapshot metadata.
* **`GET /api/v1/education/snapshots/:id`** — Retrieve snapshot metadata by identifier.

---

### 2.4 Overview Module (`/education/overview`)
* **`GET /api/v1/education/overview`**
  * Query Parameters: `period` (optional, default `'2026'`), `regionId` (optional).
  * Returns: National KPIs (`totalSchools`, `totalStudents`, `totalTeachers`, `totalUniversities`, `studentTeacherRatio`, `avgNationalScore`, `nationalGraduationRate`), `levelDistribution`, `enrollmentTrends`, `topRegions`, and `snapshotInfo`.

---

### 2.5 Schools Module (`/education/schools`)
* **`GET /api/v1/education/schools`**
  * Query Parameters: `page` (default `1`), `limit` (default `20`), `search`, `regionId`, `educationLevel` (`SD`, `SMP`, `SMA`, `SMK`), `ownership` (`Negeri`, `Swasta`), `accreditation` (`A`, `B`, `C`).
  * Returns: Array of school records wrapped in 6-key envelope with `meta.pagination`.
* **`GET /api/v1/education/schools/:id`** — Comprehensive school detail with associated region.

---

### 2.6 Universities Module (`/education/universities`)
* **`GET /api/v1/education/universities`**
  * Query Parameters: `page` (default `1`), `limit` (default `20`), `search`, `regionId`, `type` (`PTN`, `PTS`, `PTKIN`, `Politeknik`), `accreditation` (`Unggul`, `Baik Sekali`, `Baik`).
  * Returns: Array of universities with `meta.pagination`.
* **`GET /api/v1/education/universities/:id`** — Single university details and full list of academic programs.

---

### 2.7 Students & Teachers Modules
* **`GET /api/v1/education/students`** (`regionId` optional) — Aggregated student demographics and ratios.
* **`GET /api/v1/education/teachers`** (`regionId` optional) — Aggregated teacher counts and student-to-teacher ratio (STR).

---

### 2.8 Geography & Maps Module (`/education/regions`)
* **`GET /api/v1/education/regions`** — Provinces with island cluster, performance index, and accreditation breakdown.
* **`GET /api/v1/education/regions/map`** (`institutionType`: `'all'`, `'schools'`, `'universities'`) — Institution marker coordinates and GeoJSON data.
* **`GET /api/v1/education/regions/:id`** — Provincial profile and stats.

---

### 2.9 Analytics Module (`/education/analytics`)
* **`GET /api/v1/education/analytics/enrollment`** — Multi-year enrollment trends across SD, SMP, SMA, SMK, and Higher Education.
* **`GET /api/v1/education/analytics/graduation`** — National completion and graduation rates.
* **`GET /api/v1/education/analytics/performance`** — 6-Dimension radar chart benchmarks.
* **`GET /api/v1/education/analytics/distribution`** — Island distribution matrix.
* **`GET /api/v1/education/analytics/disparity-3t`** — K-Means disparity clusters (`K=3`), 5-Pillar SPM benchmark scores, and 514 regency 3T summary.
* **`GET /api/v1/education/analytics/budget-efficiency`** — National education budget allocations, spending per student, and fiscal efficiency vs IPM quadrants.
* **`GET /api/v1/education/analytics/forecasting-baseline`** — Teacher retirement cohort baselines, PPPK quotas, and 2026–2030 projection parameters.
* **`GET /api/v1/education/analytics/policy-briefs`** — Standardized policy brief templates (Bappenas/Kemendikbud) with snapshot evidence bindings.

---

### 2.10 Calendar Module (`/education/calendar`)
* **`GET /api/v1/education/calendar`** (`category`, `status`, `targetAudience`) — FullCalendar-compatible academic events.
* **`GET /api/v1/education/calendar/upcoming`** — Next upcoming academic milestones.

---

### 2.11 Reports Module (`/education/reports`)
* **`GET /api/v1/education/reports/summary`** (`period` optional) — Executive narrative summary, highlights, and recommendations.
* **`GET /api/v1/education/reports/export-data`** (`type`: `'all'`, `'regions'`, `'schools'`, `'universities'`) — Flattened datasets for ExcelJS and jsPDF.

---

### 2.12 Domain Cards (`/cards`) & Page Cards (`/pages`)
* **`GET /api/v1/cards`** — Five database operational card aggregates (`sources`, `imports`, `programs`, `partnerships`, `reports`) wrapped in the 6-key envelope with custom `meta` (`source`, `generatedAt`, `isDemoData`). See [card-data-tables.md](card-data-tables.md).
* **`GET /api/v1/pages`** — Discover all 12 registered QA card pages and metadata.
* **`GET /api/v1/pages/:page/cards`** — List cards for one sidebar page.
* **`GET /api/v1/pages/:page/cards/:cardId`** — Query a single isolated card with source provenance and filter validation. See [page-card-qa.md](page-card-qa.md) and [postman/page-card-endpoints.md](postman/page-card-endpoints.md).

---

## 3. OpenAPI 3.0 & Swagger UI Specification

* **Interactive Swagger UI:** `http://localhost:4000/api/docs` (supports `Authorize` with JWT Bearer token)
* **OpenAPI 3.0 JSON Specification:** [`docs/openapi.json`](openapi.json)
* **Postman Collection:** [`docs/postman/page-cards.postman_collection.json`](postman/page-cards.postman_collection.json)

import { OpenAPIObject } from '@nestjs/swagger';

function envelopeSchema(
  dataSchema: Record<string, any>,
  options: {
    message?: string;
    metaSchema?: Record<string, any>;
  } = {},
) {
  return {
    type: 'object',
    required: ['success', 'message', 'data', 'meta', 'error', 'requestId'],
    properties: {
      success: { type: 'boolean', example: true },
      message: { type: 'string', example: options.message || 'Request processed successfully' },
      data: dataSchema,
      meta: options.metaSchema || { $ref: '#/components/schemas/SnapshotMeta' },
      error: { type: 'object', nullable: true, additionalProperties: true, example: null },
      requestId: {
        type: 'string',
        nullable: true,
        example: '9c3f1f6a-8c2d-4c87-a088-58cb85a31099',
      },
    },
  };
}

function paginatedMetaSchema() {
  return {
    type: 'object',
    properties: {
      snapshotId: { type: 'string', example: 'snp-2026-10-20' },
      snapshotDate: { type: 'string', format: 'date-time', example: '2026-10-20T00:00:00.000Z' },
      period: { type: 'string', example: '2026' },
      source: { type: 'string', example: 'EduAtlas Demo Dataset' },
      isDemoData: { type: 'boolean', example: true },
      pagination: { $ref: '#/components/schemas/PaginationMeta' },
    },
  };
}

const nullMeta = { type: 'object', nullable: true, additionalProperties: true, example: null };

interface EndpointSchemaSpec {
  status?: '200' | '201';
  description: string;
  message?: string;
  data: Record<string, any>;
  meta?: Record<string, any>;
  errors?: Array<'400' | '401' | '403' | '404' | '501'>;
}

const ENDPOINT_SPECS: Record<string, EndpointSchemaSpec> = {
  'GET /api/v1/health': {
    description: 'Service health status',
    data: { $ref: '#/components/schemas/HealthData' },
  },
  'GET /api/v1/version': {
    description: 'Service semantic version and runtime info',
    message: 'Service version retrieved successfully',
    data: { $ref: '#/components/schemas/VersionData' },
    meta: nullMeta,
  },
  'GET /api/v1/public': {
    description: 'Public platform capabilities and discoverable endpoints',
    message: 'Public platform metadata retrieved successfully',
    data: { $ref: '#/components/schemas/PublicInfoData' },
    meta: nullMeta,
  },
  'GET /api/v1/monitoring': {
    description: 'System health, memory usage, and PostgreSQL table counts (ADMIN only)',
    message: 'Monitoring metrics retrieved successfully',
    data: { $ref: '#/components/schemas/MonitoringMetrics' },
    meta: nullMeta,
    errors: ['401', '403'],
  },
  'GET /api/v1/activities': {
    description: 'Paginated system audit activity logs (ADMIN only)',
    message: 'Activity logs retrieved successfully',
    data: { type: 'array', items: { $ref: '#/components/schemas/ActivityLogItem' } },
    meta: {
      type: 'object',
      properties: { pagination: { $ref: '#/components/schemas/PaginationMeta' } },
    },
    errors: ['401', '403'],
  },
  'POST /api/v1/auth/login': {
    description: 'Authenticated user and JWT access/refresh tokens',
    message: 'Login successful',
    data: { $ref: '#/components/schemas/AuthSession' },
    meta: nullMeta,
    errors: ['400', '401'],
  },
  'POST /api/v1/auth/refresh': {
    description: 'Rotated JWT access and refresh tokens',
    message: 'Token refreshed successfully',
    data: { $ref: '#/components/schemas/AuthSession' },
    meta: nullMeta,
    errors: ['400', '401'],
  },
  'POST /api/v1/auth/logout': {
    description: 'Active refresh session revoked (data: null)',
    message: 'Logged out successfully',
    data: { type: 'object', nullable: true, example: null },
    meta: nullMeta,
    errors: ['401'],
  },
  'GET /api/v1/auth/me': {
    description: 'Authenticated user profile',
    message: 'Current user fetched successfully',
    data: { $ref: '#/components/schemas/AuthUser' },
    meta: nullMeta,
    errors: ['401'],
  },
  'GET /api/v1/education/snapshots': {
    description: 'List of historical education snapshots',
    data: { type: 'array', items: { $ref: '#/components/schemas/Snapshot' } },
  },
  'GET /api/v1/education/snapshots/latest': {
    description: 'Latest education snapshot metadata',
    data: { $ref: '#/components/schemas/Snapshot' },
    errors: ['404'],
  },
  'GET /api/v1/education/snapshots/{id}': {
    description: 'Snapshot metadata by ID',
    data: { $ref: '#/components/schemas/Snapshot' },
    errors: ['404'],
  },
  'GET /api/v1/education/overview': {
    description: 'National aggregated education KPIs, level distribution, enrollment trends, and top regions',
    data: { $ref: '#/components/schemas/OverviewData' },
  },
  'GET /api/v1/education/schools': {
    description: 'Paginated list of schools with filtering',
    data: { type: 'array', items: { $ref: '#/components/schemas/School' } },
    meta: paginatedMetaSchema(),
  },
  'GET /api/v1/education/schools/{id}': {
    description: 'Single school detail with associated region',
    data: { $ref: '#/components/schemas/School' },
    errors: ['404'],
  },
  'GET /api/v1/education/universities': {
    description: 'Paginated list of universities with filtering',
    data: { type: 'array', items: { $ref: '#/components/schemas/University' } },
    meta: paginatedMetaSchema(),
  },
  'GET /api/v1/education/universities/{id}': {
    description: 'Single university detail with academic programs',
    data: { $ref: '#/components/schemas/University' },
    errors: ['404'],
  },
  'GET /api/v1/education/students': {
    description: 'Aggregated student enrollment statistics and distribution',
    data: { $ref: '#/components/schemas/StudentStatistics' },
  },
  'GET /api/v1/education/teachers': {
    description: 'Aggregated teacher statistics and student-to-teacher ratio (STR)',
    data: { $ref: '#/components/schemas/TeacherStatistics' },
  },
  'GET /api/v1/education/regions': {
    description: 'List of Indonesian provinces with aggregate education metrics',
    data: { type: 'array', items: { $ref: '#/components/schemas/Region' } },
  },
  'GET /api/v1/education/regions/map': {
    description: 'Geospatial map markers and regional coordinates',
    data: { $ref: '#/components/schemas/GeographyMapData' },
  },
  'GET /api/v1/education/regions/{id}': {
    description: 'Provincial profile, sample schools, and linked universities',
    data: { $ref: '#/components/schemas/RegionDetail' },
    errors: ['404'],
  },
  'GET /api/v1/education/analytics/enrollment': {
    description: 'Multi-year enrollment trends across education levels',
    data: { type: 'array', items: { $ref: '#/components/schemas/EnrollmentTrendPoint' } },
  },
  'GET /api/v1/education/analytics/graduation': {
    description: 'National and per-level graduation metrics',
    data: { $ref: '#/components/schemas/GraduationAnalyticsData' },
  },
  'GET /api/v1/education/analytics/performance': {
    description: 'Six-dimension radar benchmarks and regional scores',
    data: { $ref: '#/components/schemas/PerformanceAnalyticsData' },
  },
  'GET /api/v1/education/analytics/distribution': {
    description: 'Geographical and island distribution analytics',
    data: { $ref: '#/components/schemas/DistributionAnalyticsData' },
  },
  'GET /api/v1/education/analytics/disparity-3t': {
    description: '3T disparity clusters (K-Means K=3), 5-pillar SPM radar, and 514 regencies dataset',
    data: { $ref: '#/components/schemas/Disparity3TData' },
  },
  'GET /api/v1/education/analytics/budget-efficiency': {
    description: 'Provincial APBD 20% budget allocations, BOS/DAK absorption, and IPM efficiency',
    data: { $ref: '#/components/schemas/BudgetEfficiencyData' },
  },
  'GET /api/v1/education/analytics/forecasting-baseline': {
    description: 'Teacher retirement cohort baselines and 2026-2030 simulation parameters',
    data: { $ref: '#/components/schemas/ForecastingBaselineData' },
  },
  'GET /api/v1/education/analytics/policy-briefs': {
    description: 'Standardized Bappenas/Kemendikbud policy brief templates',
    data: { type: 'array', items: { $ref: '#/components/schemas/PolicyBriefItem' } },
  },
  'GET /api/v1/education/calendar': {
    description: 'Filtered academic calendar events',
    data: { type: 'array', items: { $ref: '#/components/schemas/AcademicEvent' } },
  },
  'GET /api/v1/education/calendar/upcoming': {
    description: 'Upcoming academic milestones and events',
    data: { type: 'array', items: { $ref: '#/components/schemas/AcademicEvent' } },
  },
  'GET /api/v1/education/reports/summary': {
    description: 'Executive education summary narrative and highlights',
    data: { $ref: '#/components/schemas/ReportSummary' },
  },
  'GET /api/v1/education/reports/export-data': {
    description: 'Structured tabular export datasets (regions, schools, universities)',
    data: { $ref: '#/components/schemas/ReportExportData' },
  },
  'GET /api/v1/cards': {
    description: 'Five operational domain card aggregates from PostgreSQL tables',
    data: { type: 'array', items: { $ref: '#/components/schemas/CardSummary' } },
    meta: { $ref: '#/components/schemas/CardMeta' },
  },
  'GET /api/v1/pages': {
    description: 'QA catalog of all 12 base sidebar pages and their cards',
    data: { type: 'array', items: { $ref: '#/components/schemas/PageCatalogEntry' } },
    meta: { $ref: '#/components/schemas/PageCatalogMeta' },
  },
  'GET /api/v1/pages/{page}/cards': {
    description: 'Card catalog for a specific sidebar page (1-element array)',
    data: { type: 'array', items: { $ref: '#/components/schemas/PageCatalogEntry' } },
    meta: { $ref: '#/components/schemas/PageCatalogMeta' },
    errors: ['404'],
  },
  'GET /api/v1/pages/{page}/cards/{cardId}': {
    description: 'Single isolated page card query result with provenance metadata',
    data: { $ref: '#/components/schemas/PageCardResult' },
    meta: { $ref: '#/components/schemas/PageCardMeta' },
    errors: ['400', '404', '501'],
  },
};

export function enrichOpenApiDocument(doc: OpenAPIObject): OpenAPIObject {
  doc.components = doc.components || {};
  doc.components.schemas = {
    ...(doc.components.schemas || {}),
    PaginationMeta: {
      type: 'object',
      required: ['page', 'limit', 'total', 'totalPages', 'hasNextPage', 'hasPrevPage'],
      properties: {
        page: { type: 'integer', example: 1 },
        limit: { type: 'integer', example: 20 },
        total: { type: 'integer', example: 300 },
        totalPages: { type: 'integer', example: 15 },
        hasNextPage: { type: 'boolean', example: true },
        hasPrevPage: { type: 'boolean', example: false },
      },
    },
    SnapshotMeta: {
      type: 'object',
      properties: {
        snapshotId: { type: 'string', example: 'snp-2026-10-20' },
        snapshotDate: { type: 'string', format: 'date-time', example: '2026-10-20T00:00:00.000Z' },
        period: { type: 'string', example: '2026' },
        source: { type: 'string', example: 'EduAtlas Demo Dataset' },
        isDemoData: { type: 'boolean', example: true },
      },
    },
    CardMeta: {
      type: 'object',
      properties: {
        source: { type: 'string', example: 'PostgreSQL domain tables' },
        generatedAt: { type: 'string', format: 'date-time' },
        isDemoData: { type: 'boolean', example: true },
      },
    },
    PageCatalogMeta: {
      type: 'object',
      properties: {
        source: { type: 'string', example: 'Page card catalog' },
        isDemoData: { type: 'boolean', nullable: true, example: null },
      },
    },
    PageCardMeta: {
      type: 'object',
      properties: {
        tables: { type: 'array', items: { type: 'string' }, example: ['directory.regions'] },
        coverage: { type: 'string', example: 'regional-aggregates' },
        filters: { type: 'object', additionalProperties: true },
        isDemoData: { type: 'boolean', nullable: true, example: true },
        provenance: { type: 'string', enum: ['record-flags', 'unverified'], example: 'record-flags' },
        rowCount: { type: 'integer', example: 1 },
        totalRecords: { type: 'integer', nullable: true, example: 300 },
        possiblyTruncated: { type: 'boolean', nullable: true, example: false },
        generatedAt: { type: 'string', format: 'date-time' },
      },
    },
    ApiErrorBody: {
      type: 'object',
      required: ['code'],
      properties: {
        code: {
          type: 'string',
          enum: [
            'VALIDATION_ERROR',
            'BAD_REQUEST',
            'UNAUTHORIZED',
            'FORBIDDEN',
            'NOT_FOUND',
            'CONFLICT',
            'TOO_MANY_REQUESTS',
            'NOT_IMPLEMENTED',
            'INTERNAL_SERVER_ERROR',
          ],
          example: 'NOT_FOUND',
        },
        details: {
          type: 'array',
          nullable: true,
          items: { type: 'object', additionalProperties: true },
        },
      },
    },
    ErrorEnvelope: {
      type: 'object',
      required: ['success', 'message', 'data', 'meta', 'error', 'requestId'],
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Requested resource not found' },
        data: { type: 'object', nullable: true, example: null },
        meta: { type: 'object', nullable: true, example: null },
        error: { $ref: '#/components/schemas/ApiErrorBody' },
        requestId: { type: 'string', nullable: true, example: '9c3f1f6a-8c2d-4c87-a088-58cb85a31099' },
      },
    },
    HealthData: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'ok' },
        uptime: { type: 'number', example: 42.15 },
        timestamp: { type: 'string', format: 'date-time' },
        service: { type: 'string', example: 'EduAtlas Backend API' },
        version: { type: 'string', example: '1.0.0' },
      },
    },
    VersionData: {
      type: 'object',
      properties: {
        service: { type: 'string', example: 'EduAtlas API' },
        version: { type: 'string', example: '1.2.0' },
        environment: { type: 'string', example: 'development' },
        nodeVersion: { type: 'string', example: 'v24.18.1' },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
    PublicInfoData: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'EduAtlas' },
        tagline: { type: 'string', example: 'Explore Education Through Data.' },
        version: { type: 'string', example: '1.2.0' },
        authMode: { type: 'string', example: 'public-analytics-with-admin-observability' },
        docsUrl: { type: 'string', example: '/api/docs' },
        endpoints: { type: 'object', additionalProperties: { type: 'string' } },
      },
    },
    AuthUser: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid', example: '11111111-1111-4111-8111-111111111101' },
        name: { type: 'string', example: 'Vincent Owner' },
        email: { type: 'string', format: 'email', example: 'vincent@owner.com' },
        role: { type: 'string', enum: ['ADMIN', 'MEMBER'], example: 'ADMIN' },
        isActive: { type: 'boolean', example: true },
        lastLoginAt: { type: 'string', format: 'date-time', nullable: true },
      },
    },
    AuthTokens: {
      type: 'object',
      properties: {
        accessToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
        refreshToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
      },
    },
    AuthSession: {
      type: 'object',
      properties: {
        user: { $ref: '#/components/schemas/AuthUser' },
        tokens: { $ref: '#/components/schemas/AuthTokens' },
      },
    },
    MonitoringMetrics: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['healthy', 'degraded'], example: 'healthy' },
        uptimeSeconds: { type: 'integer', example: 320 },
        database: {
          type: 'object',
          properties: {
            status: { type: 'string', example: 'up' },
            counts: {
              type: 'object',
              properties: {
                users: { type: 'integer', example: 5 },
                regions: { type: 'integer', example: 22 },
                schools: { type: 'integer', example: 300 },
                universities: { type: 'integer', example: 27 },
                activityLogs: { type: 'integer', example: 12 },
              },
            },
          },
        },
        memory: {
          type: 'object',
          properties: {
            rssMb: { type: 'integer', example: 96 },
            heapUsedMb: { type: 'integer', example: 48 },
            heapTotalMb: { type: 'integer', example: 64 },
          },
        },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
    ActivityLogItem: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        actorId: { type: 'string', format: 'uuid', nullable: true },
        actorEmail: { type: 'string', format: 'email', nullable: true, example: 'tests@mail.com' },
        action: { type: 'string', example: 'AUTH_LOGIN' },
        resource: { type: 'string', nullable: true, example: 'auth' },
        method: { type: 'string', nullable: true, example: 'POST' },
        path: { type: 'string', nullable: true, example: '/api/v1/auth/login' },
        statusCode: { type: 'integer', nullable: true, example: 200 },
        requestId: { type: 'string', nullable: true },
        metadata: { type: 'object', nullable: true, additionalProperties: true },
        created_at: { type: 'string', format: 'date-time' },
      },
    },
    Snapshot: {
      type: 'object',
      properties: {
        id: { type: 'string', example: 'snp-2026-10-20' },
        snapshotDate: { type: 'string', format: 'date-time' },
        period: { type: 'string', example: '2026' },
        source: { type: 'string', example: 'EduAtlas Demo Dataset' },
        version: { type: 'string', example: '1.2.0' },
        isDemoData: { type: 'boolean', example: true },
        totalSchools: { type: 'integer', example: 125482 },
        totalStudents: { type: 'integer', example: 42560321 },
        totalTeachers: { type: 'integer', example: 2843921 },
        totalUniversities: { type: 'integer', example: 3216 },
        notes: { type: 'string', nullable: true },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
    Region: {
      type: 'object',
      properties: {
        id: { type: 'string', example: 'reg-jawa-barat' },
        name: { type: 'string', example: 'Jawa Barat' },
        island: { type: 'string', example: 'Jawa' },
        capital: { type: 'string', example: 'Bandung' },
        latitude: { type: 'number', example: -6.9175 },
        longitude: { type: 'number', example: 107.6191 },
        totalSchools: { type: 'integer', example: 18254 },
        totalStudents: { type: 'integer', example: 8421235 },
        totalTeachers: { type: 'integer', example: 452100 },
        totalUniversities: { type: 'integer', example: 382 },
        avgPerformanceScore: { type: 'number', example: 84.5 },
        accreditationA: { type: 'integer', example: 7400 },
        accreditationB: { type: 'integer', example: 8200 },
        accreditationC: { type: 'integer', example: 2654 },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
    RegionDetail: {
      type: 'object',
      properties: {
        region: { $ref: '#/components/schemas/Region' },
        schoolsSample: { type: 'array', items: { $ref: '#/components/schemas/School' } },
        universities: { type: 'array', items: { $ref: '#/components/schemas/University' } },
      },
    },
    AcademicProgram: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        universityId: { type: 'string' },
        name: { type: 'string', example: 'Teknik Informatika' },
        degree: { type: 'string', example: 'S1' },
        accreditation: { type: 'string', example: 'Unggul' },
        faculty: { type: 'string', nullable: true },
      },
    },
    School: {
      type: 'object',
      properties: {
        id: { type: 'string', example: 'sch-0001' },
        name: { type: 'string', example: 'SMA Negeri 1 Bandung' },
        npsn: { type: 'string', example: '20219271' },
        educationLevel: { type: 'string', enum: ['SD', 'SMP', 'SMA', 'SMK'], example: 'SMA' },
        ownership: { type: 'string', enum: ['Negeri', 'Swasta'], example: 'Negeri' },
        regionId: { type: 'string', example: 'reg-jawa-barat' },
        regionName: { type: 'string', example: 'Jawa Barat' },
        city: { type: 'string', example: 'Kota Bandung' },
        latitude: { type: 'number', example: -6.9122 },
        longitude: { type: 'number', example: 107.6128 },
        studentCount: { type: 'integer', example: 1120 },
        teacherCount: { type: 'integer', example: 68 },
        accreditation: { type: 'string', enum: ['A', 'B', 'C'], example: 'A' },
        facilitiesScore: { type: 'number', example: 92.4 },
        isDemoData: { type: 'boolean', example: true },
        region: { $ref: '#/components/schemas/Region' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
    University: {
      type: 'object',
      properties: {
        id: { type: 'string', example: 'uni-itb' },
        name: { type: 'string', example: 'Institut Teknologi Bandung' },
        code: { type: 'string', example: 'ITB' },
        type: { type: 'string', enum: ['PTN', 'PTS', 'PTKIN', 'Politeknik'], example: 'PTN' },
        regionId: { type: 'string', example: 'reg-jawa-barat' },
        regionName: { type: 'string', example: 'Jawa Barat' },
        city: { type: 'string', example: 'Kota Bandung' },
        latitude: { type: 'number', example: -6.8915 },
        longitude: { type: 'number', example: 107.6107 },
        facultyCount: { type: 'integer', example: 12 },
        programCount: { type: 'integer', example: 130 },
        studentCount: { type: 'integer', example: 26800 },
        lecturerCount: { type: 'integer', example: 1420 },
        accreditation: { type: 'string', example: 'Unggul' },
        nationalRank: { type: 'integer', nullable: true, example: 2 },
        isDemoData: { type: 'boolean', example: true },
        region: { $ref: '#/components/schemas/Region' },
        programs: { type: 'array', items: { $ref: '#/components/schemas/AcademicProgram' } },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
    OverviewData: {
      type: 'object',
      properties: {
        kpi: {
          type: 'object',
          properties: {
            totalSchools: { type: 'integer', example: 125482 },
            totalStudents: { type: 'integer', example: 42560321 },
            totalTeachers: { type: 'integer', example: 2843921 },
            totalUniversities: { type: 'integer', example: 3216 },
            studentTeacherRatio: { type: 'number', example: 15.0 },
            avgNationalScore: { type: 'number', example: 80.5 },
            nationalGraduationRate: { type: 'number', example: 98.9 },
          },
        },
        levelDistribution: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              level: { type: 'string', example: 'SD (Sekolah Dasar)' },
              count: { type: 'integer' },
              students: { type: 'integer' },
              color: { type: 'string', example: '#153B66' },
            },
          },
        },
        enrollmentTrends: {
          type: 'array',
          items: { $ref: '#/components/schemas/EnrollmentTrendPoint' },
        },
        topRegions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              name: { type: 'string' },
              island: { type: 'string' },
              schools: { type: 'integer' },
              students: { type: 'integer' },
              teachers: { type: 'integer' },
              universities: { type: 'integer' },
              performanceScore: { type: 'number' },
            },
          },
        },
        snapshotInfo: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'snp-2026-10-20' },
            date: { type: 'string', example: '2026-10-20' },
            period: { type: 'string', example: '2026' },
            source: { type: 'string', example: 'EduAtlas Demo Dataset' },
            isDemoData: { type: 'boolean', example: true },
          },
        },
      },
    },
    StudentStatistics: {
      type: 'object',
      properties: {
        totalStudents: { type: 'integer', example: 42560321 },
        levelBreakdown: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              level: { type: 'string' },
              count: { type: 'integer' },
              percentage: { type: 'number' },
            },
          },
        },
        genderDistribution: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              gender: { type: 'string' },
              count: { type: 'integer' },
              percentage: { type: 'number' },
              color: { type: 'string' },
            },
          },
        },
        retentionRate: { type: 'number', example: 94.2 },
        grossEnrollmentRatio: {
          type: 'object',
          properties: {
            sd: { type: 'number', example: 106.2 },
            smp: { type: 'number', example: 92.4 },
            smaSmk: { type: 'number', example: 85.8 },
            perguruanTinggi: { type: 'number', example: 31.5 },
          },
        },
        regionalDistribution: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              regionId: { type: 'string' },
              name: { type: 'string' },
              students: { type: 'integer' },
            },
          },
        },
      },
    },
    TeacherStatistics: {
      type: 'object',
      properties: {
        totalTeachers: { type: 'integer', example: 2843921 },
        nationalRatio: { type: 'number', example: 15.0 },
        employmentStatus: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              status: { type: 'string' },
              count: { type: 'integer' },
              percentage: { type: 'number' },
              color: { type: 'string' },
            },
          },
        },
        certification: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              count: { type: 'integer' },
              percentage: { type: 'number' },
            },
          },
        },
        qualification: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              degree: { type: 'string' },
              count: { type: 'integer' },
              percentage: { type: 'number' },
            },
          },
        },
        regionalRatios: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              regionId: { type: 'string' },
              regionName: { type: 'string' },
              teachers: { type: 'integer' },
              students: { type: 'integer' },
              ratio: { type: 'number' },
            },
          },
        },
      },
    },
    GeographyMapData: {
      type: 'object',
      properties: {
        regionsGeoJson: {
          type: 'object',
          properties: {
            type: { type: 'string', example: 'FeatureCollection' },
            features: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  type: { type: 'string', example: 'Feature' },
                  geometry: {
                    type: 'object',
                    properties: {
                      type: { type: 'string', example: 'Point' },
                      coordinates: { type: 'array', items: { type: 'number' } },
                    },
                  },
                  properties: { type: 'object', additionalProperties: true },
                },
              },
            },
          },
        },
        markers: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              name: { type: 'string' },
              type: { type: 'string', enum: ['School', 'University'] },
              category: { type: 'string' },
              ownership: { type: 'string', nullable: true },
              coordinates: { type: 'array', items: { type: 'number' } },
              city: { type: 'string' },
              regionName: { type: 'string' },
              accreditation: { type: 'string' },
              studentCount: { type: 'integer' },
            },
          },
        },
        meta: {
          type: 'object',
          properties: {
            totalMarkers: { type: 'integer' },
            totalRegions: { type: 'integer' },
            center: { type: 'array', items: { type: 'number' }, example: [-2.5489, 118.0149] },
            zoom: { type: 'integer', example: 5 },
          },
        },
      },
    },
    EnrollmentTrendPoint: {
      type: 'object',
      properties: {
        year: { type: 'integer', example: 2026 },
      },
      additionalProperties: { type: 'number' },
    },
    EducationIndicator: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        category: { type: 'string', example: 'graduation' },
        metricName: { type: 'string' },
        year: { type: 'integer', example: 2026 },
        value: { type: 'number', example: 98.9 },
        unit: { type: 'string', nullable: true },
      },
    },
    GraduationAnalyticsData: {
      type: 'object',
      properties: {
        trends: { type: 'array', items: { $ref: '#/components/schemas/EducationIndicator' } },
        levelGraduationRates: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              level: { type: 'string', example: 'SMA' },
              rate: { type: 'number', example: 98.2 },
              dropoutRate: { type: 'number', example: 1.8 },
            },
          },
        },
      },
    },
    PerformanceAnalyticsData: {
      type: 'object',
      properties: {
        regionalScores: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              region: { type: 'string' },
              island: { type: 'string' },
              score: { type: 'number' },
              accreditationA: { type: 'integer' },
              accreditationB: { type: 'integer' },
              accreditationC: { type: 'integer' },
            },
          },
        },
        radarCategories: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              metric: { type: 'string' },
              max: { type: 'integer', example: 100 },
            },
          },
        },
        radarData: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              region: { type: 'string' },
            },
            additionalProperties: { type: 'number' },
          },
        },
      },
    },
    DistributionAnalyticsData: {
      type: 'object',
      properties: {
        byIsland: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              island: { type: 'string', example: 'Jawa' },
              schools: { type: 'integer' },
              students: { type: 'integer' },
              teachers: { type: 'integer' },
              universities: { type: 'integer' },
              studentTeacherRatio: { type: 'number' },
            },
          },
        },
      },
    },
    Disparity3TData: {
      type: 'object',
      properties: {
        generated_at: { type: 'string', format: 'date', example: '2026-11-22' },
        summary: {
          type: 'object',
          properties: {
            totalRegencies: { type: 'integer', example: 514 },
            total3TRegencies: { type: 'integer', example: 132 },
            totalNon3TRegencies: { type: 'integer', example: 382 },
            percentage3T: { type: 'number', example: 25.7 },
            kmeansClusters: { type: 'integer', example: 3 },
          },
          additionalProperties: true,
        },
        spm5Pillars: { type: 'array', items: { type: 'object', additionalProperties: true } },
        islandComparison: { type: 'array', items: { type: 'object', additionalProperties: true } },
        regencies: { type: 'array', items: { type: 'object', additionalProperties: true } },
      },
    },
    BudgetEfficiencyData: {
      type: 'object',
      properties: {
        generated_at: { type: 'string', format: 'date', example: '2026-11-22' },
        nationalBudgetSummary: { type: 'object', additionalProperties: true },
        provinces: { type: 'array', items: { type: 'object', additionalProperties: true } },
      },
    },
    ForecastingBaselineData: {
      type: 'object',
      properties: {
        generated_at: { type: 'string', format: 'date', example: '2026-11-22' },
        baselineYear: { type: 'integer', example: 2026 },
        projectionEndYear: { type: 'integer', example: 2030 },
        nationalBaseline: { type: 'object', additionalProperties: true },
        islandBaselines: { type: 'array', items: { type: 'object', additionalProperties: true } },
        defaultParameters: { type: 'object', additionalProperties: true },
      },
    },
    PolicyBriefItem: {
      type: 'object',
      properties: {
        id: { type: 'string', example: 'pb-001' },
        slug: { type: 'string', example: 'intervensi-guru-3t' },
        title: { type: 'string' },
        category: { type: 'string' },
        status: { type: 'string' },
        date: { type: 'string', example: '2026-11-22' },
        author: { type: 'string' },
        targetAgencies: { type: 'array', items: { type: 'string' } },
        executiveSummary: { type: 'string' },
        keyEvidence: { type: 'array', items: { type: 'object', additionalProperties: true } },
        rootCauses: { type: 'array', items: { type: 'string' } },
        shortTermActions: { type: 'array', items: { type: 'object', additionalProperties: true } },
        mediumTermActions: { type: 'array', items: { type: 'object', additionalProperties: true } },
      },
    },
    AcademicEvent: {
      type: 'object',
      properties: {
        id: { type: 'string', example: 'evt-2026-utbk' },
        title: { type: 'string', example: 'UTBK-SNBT Gelombang 1' },
        description: { type: 'string', nullable: true },
        startDate: { type: 'string', example: '2026-04-28' },
        endDate: { type: 'string', example: '2026-05-04' },
        category: { type: 'string', enum: ['Akademik', 'Ujian', 'Libur', 'Pendaftaran', 'Milestone'] },
        status: { type: 'string', enum: ['Upcoming', 'Ongoing', 'Completed'] },
        targetAudience: { type: 'string', example: 'Semua' },
        color: { type: 'string', nullable: true, example: '#153B66' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
    ReportSummary: {
      type: 'object',
      properties: {
        title: { type: 'string', example: 'Laporan Eksekutif Statistik Pendidikan Indonesia' },
        snapshotId: { type: 'string', example: 'snp-2026-10-20' },
        snapshotDate: { type: 'string', example: '2026-10-20' },
        period: { type: 'string', example: '2026' },
        source: { type: 'string', example: 'EduAtlas Demo Dataset' },
        isDemoData: { type: 'boolean', example: true },
        summary: {
          type: 'object',
          properties: {
            totalSchools: { type: 'integer' },
            totalStudents: { type: 'integer' },
            totalTeachers: { type: 'integer' },
            totalUniversities: { type: 'integer' },
            studentTeacherRatio: { type: 'number' },
            avgNationalScore: { type: 'number' },
          },
        },
        highlights: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              topic: { type: 'string' },
              detail: { type: 'string' },
            },
          },
        },
        recommendations: { type: 'array', items: { type: 'string' } },
      },
    },
    ReportExportData: {
      type: 'object',
      properties: {
        meta: {
          type: 'object',
          properties: {
            generatedAt: { type: 'string', format: 'date-time' },
            snapshotId: { type: 'string' },
            period: { type: 'string' },
            source: { type: 'string' },
            isDemoData: { type: 'boolean' },
          },
        },
        regions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              ID: { type: 'string' },
              Provinsi: { type: 'string' },
              Pulau: { type: 'string' },
              Ibukota: { type: 'string' },
              Total_Sekolah: { type: 'integer' },
              Total_Siswa: { type: 'integer' },
              Total_Guru: { type: 'integer' },
              Total_Universitas: { type: 'integer' },
              Skor_Mutu: { type: 'number' },
              Akreditasi_A: { type: 'integer' },
            },
          },
        },
        schools: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              ID: { type: 'string' },
              Nama_Sekolah: { type: 'string' },
              NPSN: { type: 'string' },
              Jenjang: { type: 'string' },
              Status: { type: 'string' },
              Provinsi: { type: 'string' },
              Kota: { type: 'string' },
              Jumlah_Siswa: { type: 'integer' },
              Jumlah_Guru: { type: 'integer' },
              Akreditasi: { type: 'string' },
              Skor_Fasilitas: { type: 'number' },
            },
          },
        },
        universities: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              ID: { type: 'string' },
              Nama_Kampus: { type: 'string' },
              Kode: { type: 'string' },
              Kategori: { type: 'string' },
              Provinsi: { type: 'string' },
              Kota: { type: 'string' },
              Fakultas: { type: 'integer' },
              Prodi: { type: 'integer' },
              Jumlah_Mahasiswa: { type: 'integer' },
              Jumlah_Dosen: { type: 'integer' },
              Akreditasi: { type: 'string' },
              Peringkat_Nasional: { type: 'integer', nullable: true },
            },
          },
        },
      },
    },
    CardSummary: {
      type: 'object',
      properties: {
        key: { type: 'string', example: 'sources' },
        title: { type: 'string', example: 'Sumber Data Aktif' },
        value: { type: 'integer', example: 2 },
        secondaryLabel: { type: 'string' },
        secondaryValue: { type: 'integer', example: 2 },
        isDemoData: { type: 'boolean', example: true },
      },
    },
    PageCatalogEntry: {
      type: 'object',
      properties: {
        page: { type: 'string', example: 'overview' },
        title: { type: 'string', example: 'Overview Dashboard' },
        sidebarPath: { type: 'string', example: '/overview' },
        cards: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              cardId: { type: 'string' },
              title: { type: 'string' },
              endpoint: { type: 'string' },
              supported: { type: 'boolean' },
              expectedStatus: { type: 'integer', enum: [200, 501] },
              kind: { type: 'string', nullable: true },
              tables: { type: 'array', items: { type: 'string' } },
              filters: { type: 'array', items: { type: 'string' } },
              defaultLimit: { type: 'integer', nullable: true },
              coverage: { type: 'string', nullable: true },
              unavailableReason: { type: 'string', nullable: true },
            },
          },
        },
      },
    },
    PageCardResult: {
      type: 'object',
      properties: {
        page: { type: 'string', example: 'overview' },
        cardId: { type: 'string', example: 'total-schools' },
        title: { type: 'string', example: 'Total Sekolah' },
        kind: { type: 'string', example: 'metric' },
        result: {
          oneOf: [
            { type: 'object', additionalProperties: true },
            { type: 'array', items: { type: 'object', additionalProperties: true } },
          ],
          description: 'Metric object or array of rows/series',
        },
      },
    },
  };

  doc.components.responses = {
    ...(doc.components.responses || {}),
    BadRequestError: {
      description: 'VALIDATION_ERROR or BAD_REQUEST',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorEnvelope' } } },
    },
    UnauthorizedError: {
      description: 'UNAUTHORIZED — Missing or invalid JWT Bearer token',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorEnvelope' } } },
    },
    ForbiddenError: {
      description: 'FORBIDDEN — Requires ADMIN role',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorEnvelope' } } },
    },
    NotFoundError: {
      description: 'NOT_FOUND — Requested resource not found',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorEnvelope' } } },
    },
    NotImplementedError: {
      description: 'NOT_IMPLEMENTED — Card registered without a sufficient DB source yet',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorEnvelope' } } },
    },
  };

  const errorRefMap: Record<string, string> = {
    '400': '#/components/responses/BadRequestError',
    '401': '#/components/responses/UnauthorizedError',
    '403': '#/components/responses/ForbiddenError',
    '404': '#/components/responses/NotFoundError',
    '501': '#/components/responses/NotImplementedError',
  };

  for (const [routePath, pathItem] of Object.entries(doc.paths || {})) {
    for (const [method, operation] of Object.entries(pathItem as Record<string, any>)) {
      if (!operation || typeof operation !== 'object' || !operation.responses) continue;
      const key = `${method.toUpperCase()} ${routePath}`;
      const spec = ENDPOINT_SPECS[key];
      const status = spec?.status || '200';
      const dataSchema = spec?.data || { type: 'object' };

      operation.responses[status] = {
        description: spec?.description || 'Successful 6-key response envelope',
        content: {
          'application/json': {
            schema: envelopeSchema(dataSchema, {
              message: spec?.message,
              metaSchema: spec?.meta,
            }),
          },
        },
      };

      for (const errCode of spec?.errors || []) {
        operation.responses[errCode] = { $ref: errorRefMap[errCode] };
      }
    }
  }

  return doc;
}

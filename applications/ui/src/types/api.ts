export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ApiErrorBody {
  code: string;
  details?: unknown;
}

export interface ApiEnvelope<T = unknown> {
  success: boolean;
  message: string;
  data: T | null;
  meta: (Record<string, unknown> & { pagination?: PaginationMeta }) | null;
  error: ApiErrorBody | null;
  requestId: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'MEMBER';
  isActive: boolean;
  lastLoginAt: string | null;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthSession {
  user: AuthUser;
  tokens: AuthTokens;
}

export interface MonitoringMetrics {
  status: 'healthy' | 'degraded';
  uptimeSeconds: number;
  database: {
    status: string;
    counts: {
      users: number;
      regions: number;
      schools: number;
      universities: number;
      activityLogs: number;
    };
  };
  memory: {
    rssMb: number;
    heapUsedMb: number;
    heapTotalMb: number;
  };
  timestamp: string;
}

export interface ActivityLogItem {
  id: string;
  actorId: string | null;
  actorEmail: string | null;
  action: string;
  resource: string | null;
  method: string | null;
  path: string | null;
  statusCode: number | null;
  requestId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

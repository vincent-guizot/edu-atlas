export const ROLES = {
  ADMIN: 'ADMIN',
  MEMBER: 'MEMBER',
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];

export const APP_META = {
  NAME: process.env.APP_NAME || 'EduAtlas API',
  VERSION: process.env.APP_VERSION || '1.2.0',
} as const;

export const DEFAULT_SNAPSHOT_META = {
  snapshotId: 'snp-2026-10-20',
  snapshotDate: '2026-10-20T00:00:00.000Z',
  period: '2026',
  source: 'EduAtlas Demo Dataset',
  isDemoData: true,
} as const;

export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  BAD_REQUEST: 'BAD_REQUEST',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  TOO_MANY_REQUESTS: 'TOO_MANY_REQUESTS',
  NOT_IMPLEMENTED: 'NOT_IMPLEMENTED',
  INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR',
} as const;

export const DEFAULT_SEED_USERS = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Vincent Owner',
    email: 'vincent@owner.com',
    role: ROLES.ADMIN,
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    name: 'EduAtlas Admin',
    email: 'admin@mail.com',
    role: ROLES.ADMIN,
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    name: 'QA Test Admin',
    email: 'tests@mail.com',
    role: ROLES.ADMIN,
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    name: 'Dino Researcher',
    email: 'dino@mail.com',
    role: ROLES.MEMBER,
  },
  {
    id: '11111111-1111-4111-8111-111111111105',
    name: 'Dina Analyst',
    email: 'dina@mail.com',
    role: ROLES.MEMBER,
  },
] as const;

export const DEFAULT_SEED_PASSWORD = '123';

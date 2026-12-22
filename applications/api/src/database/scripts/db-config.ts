import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';
import { ClientConfig } from 'pg';
import { SequelizeOptions } from 'sequelize-typescript';

// Load environment file (avoid overriding explicit test env vars when NODE_ENV=test)
const apiEnv = path.resolve(__dirname, '../../../.env');
const apiTestEnv = path.resolve(__dirname, '../../../.env.test');
const rootEnv = path.resolve(__dirname, '../../../../.env');

if (process.env.NODE_ENV === 'test') {
  if (fs.existsSync(apiTestEnv)) {
    dotenv.config({ path: apiTestEnv, override: false });
  }
} else {
  const envPath = fs.existsSync(apiEnv) ? apiEnv : rootEnv;
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
}

export interface ParsedDbConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  ssl: boolean;
  isNeon: boolean;
  skipDbCreate: boolean;
  connectionUrl?: string;
}

function isPlaceholderUrl(raw: string): boolean {
  return /<[^>]+>|ep-xxx|your[_-]neon|user:password@host/i.test(raw);
}

export function parseValidPgUrl(raw?: string): { url: string; parsed: URL } | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || isPlaceholderUrl(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (!/^postgres(ql)?:$/i.test(parsed.protocol) || !parsed.hostname) return null;
    return { url: trimmed, parsed };
  } catch {
    return null;
  }
}

export function pickValidPgUrl(...candidates: Array<string | undefined>): { url: string; parsed: URL } | null {
  for (const candidate of candidates) {
    const hit = parseValidPgUrl(candidate);
    if (hit) return hit;
  }
  return null;
}

export function resolveDbConfig(
  overrideDatabase?: string,
  envSource: Record<string, string | undefined> = process.env,
): ParsedDbConfig {
  const isTest = envSource.NODE_ENV === 'test';
  const picked = isTest
    ? pickValidPgUrl(envSource.TEST_DATABASE_URL, envSource.DIRECT_URL, envSource.DATABASE_URL)
    : pickValidPgUrl(
        envSource.NEON_DIRECT_URL,
        envSource.NEON_DATABASE_URL,
        envSource.DIRECT_URL,
        envSource.DATABASE_URL,
      );

  let host = envSource.DB_HOST || 'localhost';
  let port = parseInt(envSource.DB_PORT || '1000', 10);
  let username = envSource.DB_USER || 'postgres';
  let password = envSource.DB_PASS !== undefined ? (envSource.DB_PASS as string) : 'admin';
  let database = envSource.DB_NAME || 'eduatlas_db';
  let ssl = envSource.DB_SSL === 'true';
  let activeUrl: string | undefined;

  if (picked) {
    const { url, parsed } = picked;
    activeUrl = url;
    host = parsed.hostname || host;
    port = parsed.port ? parseInt(parsed.port, 10) : 5432;
    username = decodeURIComponent(parsed.username || username);
    password = decodeURIComponent(parsed.password || password);
    const dbPath = parsed.pathname.replace(/^\//, '');
    if (dbPath) database = decodeURIComponent(dbPath);
    const sslMode = parsed.searchParams.get('sslmode');
    if (sslMode && sslMode !== 'disable') {
      ssl = true;
    }
  }

  const isNeon =
    host.toLowerCase().endsWith('.neon.tech') || (activeUrl || '').toLowerCase().includes('.neon.tech');
  if (isNeon && envSource.DB_SSL !== 'false') {
    ssl = true;
  }
  if (envSource.DB_SSL === 'false') {
    ssl = false;
  }

  const skipDbCreate = envSource.SKIP_DB_CREATE === 'true' || isNeon;

  return {
    host,
    port,
    username,
    password,
    database: overrideDatabase || database,
    ssl,
    isNeon,
    skipDbCreate,
    connectionUrl: activeUrl,
  };
}

const resolved = resolveDbConfig();

export const dbHost = resolved.host;
export const dbPort = resolved.port;
export const dbUser = resolved.username;
export const dbPassword = resolved.password;
export const targetDbName = resolved.database;
export const dbSsl = resolved.ssl;
export const isNeonDatabase = resolved.isNeon;
export const shouldSkipDbCreate = resolved.skipDbCreate;

export function getPgClientConfig(database = 'postgres'): ClientConfig {
  const cfg = resolveDbConfig(database);
  return {
    host: cfg.host,
    port: cfg.port,
    user: cfg.username,
    password: cfg.password,
    database: cfg.database,
    ...(cfg.ssl ? { ssl: { rejectUnauthorized: false } } : {}),
  };
}

export function getSequelizeOptions(overrideDatabase?: string): SequelizeOptions {
  const cfg = resolveDbConfig(overrideDatabase);
  return {
    dialect: 'postgres',
    host: cfg.host,
    port: cfg.port,
    username: cfg.username,
    password: cfg.password,
    database: cfg.database,
    ...(cfg.ssl
      ? {
          dialectOptions: {
            ssl: {
              require: true,
              rejectUnauthorized: false,
            },
          },
        }
      : {}),
  };
}

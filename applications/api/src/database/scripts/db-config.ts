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

export function resolveDbConfig(overrideDatabase?: string): ParsedDbConfig {
  const rawUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
  let host = process.env.DB_HOST || 'localhost';
  let port = parseInt(process.env.DB_PORT || '1000', 10);
  let username = process.env.DB_USER || 'postgres';
  let password = process.env.DB_PASS || 'admin';
  let database = process.env.DB_NAME || 'eduatlas_db';
  let ssl = process.env.DB_SSL === 'true';

  if (rawUrl && rawUrl.trim() !== '') {
    try {
      const parsed = new URL(rawUrl.trim());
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
    } catch {
      // Fallback to discrete DB_* variables if URL is malformed
    }
  }

  const isNeon = host.toLowerCase().endsWith('.neon.tech') || (rawUrl || '').toLowerCase().includes('.neon.tech');
  if (isNeon) {
    ssl = true;
  }

  const skipDbCreate = process.env.SKIP_DB_CREATE === 'true' || isNeon;

  return {
    host,
    port,
    username,
    password,
    database: overrideDatabase || database,
    ssl,
    isNeon,
    skipDbCreate,
    connectionUrl: rawUrl,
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

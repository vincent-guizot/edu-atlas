import { Sequelize } from 'sequelize-typescript';
import { QueryTypes, Transaction } from 'sequelize';

export const authTables = [
  ['system', 'users'],
  ['system', 'activity_logs'],
] as const;

export async function up(sequelize: Sequelize, transaction: Transaction) {
  await sequelize.query(
    `
    CREATE SCHEMA IF NOT EXISTS system;

    CREATE TABLE IF NOT EXISTS system.users (
      id UUID PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'MEMBER' CHECK (role IN ('ADMIN', 'MEMBER')),
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      refresh_token_hash VARCHAR(255),
      last_login_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_system_users_role ON system.users (role);

    CREATE TABLE IF NOT EXISTS system.activity_logs (
      id UUID PRIMARY KEY,
      actor_id UUID REFERENCES system.users(id) ON DELETE SET NULL,
      actor_email VARCHAR(255),
      action VARCHAR(100) NOT NULL,
      resource VARCHAR(120),
      method VARCHAR(16),
      path VARCHAR(255),
      status_code INTEGER,
      request_id VARCHAR(120),
      metadata JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_system_activity_logs_created_at
      ON system.activity_logs (created_at DESC);
    `,
    { transaction },
  );
}

export async function down(sequelize: Sequelize, transaction: Transaction) {
  for (const [schema, table] of [...authTables].reverse()) {
    await sequelize.query(`LOCK TABLE "${schema}"."${table}" IN ACCESS EXCLUSIVE MODE`, { transaction });
    const rows = await sequelize.query<{ present: boolean }>(
      `SELECT EXISTS (SELECT 1 FROM "${schema}"."${table}") AS present`,
      { type: QueryTypes.SELECT, transaction },
    );
    if (rows[0]?.present) {
      throw new Error(`Cannot undo: ${schema}.${table} still contains data.`);
    }
  }

  for (const [schema, table] of [...authTables].reverse()) {
    await sequelize.query(`DROP TABLE IF EXISTS "${schema}"."${table}"`, { transaction });
  }
}

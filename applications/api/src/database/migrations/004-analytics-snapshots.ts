import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Transaction } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';

const sources = ['budget-efficiency', 'disparity-3t', 'forecasting-baseline', 'policy-briefs'];

export async function up(sequelize: Sequelize, transaction: Transaction) {
  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS analytics.dashboard_snapshots (
      id text PRIMARY KEY,
      payload jsonb NOT NULL,
      source text NOT NULL,
      imported_at timestamptz NOT NULL DEFAULT now()
    )
  `, { transaction });
  for (const id of sources) {
    const source = `${id}-snapshot.json`;
    const payload = await readFile(join(__dirname, '../../../data', source), 'utf8');
    await sequelize.query(`
      INSERT INTO analytics.dashboard_snapshots (id, payload, source)
      VALUES ($1, $2::jsonb, $3) ON CONFLICT (id) DO NOTHING
    `, { bind: [id, payload, source], transaction });
  }
}

export async function down(sequelize: Sequelize, transaction: Transaction) {
  await sequelize.query('DROP TABLE analytics.dashboard_snapshots', { transaction });
}

import * as bcrypt from 'bcryptjs';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { DEFAULT_SEED_PASSWORD, DEFAULT_SEED_USERS } from '../../constants';

const SEED_NAME = 'default-users-v1';

export async function seedDefaultUsers(sequelize: Sequelize, undo = false) {
  return sequelize.transaction(async (transaction) => {
    await sequelize.query('SELECT pg_advisory_xact_lock(20261121, 1)', { transaction });

    const runs = await sequelize.query<{ manifest: { ids: string[] } }>(
      'SELECT manifest FROM system.seed_runs WHERE name = $1 FOR UPDATE',
      { bind: [SEED_NAME], type: QueryTypes.SELECT, transaction },
    );

    if (undo) {
      if (!runs.length) return;
      const ids = runs[0].manifest?.ids ?? DEFAULT_SEED_USERS.map((u) => u.id);
      if (ids.length > 0) {
        await sequelize.query('DELETE FROM system.activity_logs WHERE actor_id = ANY($1::uuid[])', {
          bind: [ids],
          transaction,
        });
        await sequelize.query('DELETE FROM system.users WHERE id = ANY($1::uuid[])', {
          bind: [ids],
          transaction,
        });
      }
      await sequelize.query('DELETE FROM system.seed_runs WHERE name = $1', {
        bind: [SEED_NAME],
        transaction,
      });
      return;
    }

    if (runs.length) {
      // Idempotent skip if already seeded
      return;
    }

    const passwordHash = await bcrypt.hash(DEFAULT_SEED_PASSWORD, 10);
    const ownedIds: string[] = [];

    for (const user of DEFAULT_SEED_USERS) {
      const inserted = await sequelize.query<{ id: string }>(
        `INSERT INTO system.users (id, name, email, password_hash, role, is_active, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
         ON CONFLICT (email) DO UPDATE
           SET name = EXCLUDED.name,
               role = EXCLUDED.role,
               password_hash = EXCLUDED.password_hash,
               is_active = TRUE,
               updated_at = CURRENT_TIMESTAMP
         RETURNING id`,
        {
          bind: [user.id, user.name, user.email, passwordHash, user.role],
          type: QueryTypes.SELECT,
          transaction,
        },
      );
      if (inserted[0]?.id) {
        ownedIds.push(inserted[0].id);
      }
    }

    await sequelize.query(
      'INSERT INTO system.seed_runs (name, manifest) VALUES ($1, $2::jsonb)',
      {
        bind: [SEED_NAME, JSON.stringify({ ids: ownedIds })],
        transaction,
      },
    );
  });
}

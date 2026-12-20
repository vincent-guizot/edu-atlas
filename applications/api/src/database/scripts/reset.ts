import { createDatabase } from './create-database';
import { applyMigrations, getSequelizeInstance } from './migrate';
import { seedAllDemoData } from '../seeders/card-demo';

export async function resetDatabase() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run db:reset in production environment.');
  }

  await createDatabase();
  const sequelize = getSequelizeInstance();
  try {
    await sequelize.authenticate();
    console.log('[Database Reset] Dropping domain schemas and rebuilding cleanly...');
    await sequelize.query(`
      DROP SCHEMA IF EXISTS directory CASCADE;
      DROP SCHEMA IF EXISTS academic CASCADE;
      DROP SCHEMA IF EXISTS analytics CASCADE;
      DROP SCHEMA IF EXISTS system CASCADE;
    `);
    await applyMigrations(sequelize);
    await seedAllDemoData(sequelize);
    console.log('[Database Reset] Database migrated and seeded cleanly!');
  } finally {
    await sequelize.close();
  }
}

if (require.main === module) {
  resetDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Database Reset] Failed:', err.message);
      process.exit(1);
    });
}

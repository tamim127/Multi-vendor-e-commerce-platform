import type pg from 'pg';
import { createDbPool } from '@/server/db/client';
import { migrateUp } from '@/server/db/migrator';

export const TEST_DATABASE_URL: string =
  process.env['TEST_DATABASE_URL'] || 'postgresql://postgres@localhost:5433/aureon_marketplace_test';

export function getTestPool(): pg.Pool {
  return createDbPool({
    connectionString: TEST_DATABASE_URL,
    max: 10,
    min: 1,
    connectionTimeoutMillis: 3000,
    statementTimeoutMillis: 5000,
  });
}

/** Migrates, waiting if a parallel test file holds the migration lock. */
export async function migrateForTests(pool: pg.Pool): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      await migrateUp({ pool });
      return;
    } catch (err) {
      if (attempt >= 50 || !String(err).includes('Migration lock')) throw err;
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
}

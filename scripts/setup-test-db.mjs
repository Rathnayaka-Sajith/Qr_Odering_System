// Prepares the separate TEST database only (never the team database):
//   1. creates the tables from prisma/schema.prisma (prisma db push)
//   2. applies database/migrations/007 and 008 on top (both safe to re-run)
// Usage: node scripts/setup-test-db.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { resolveTestDatabaseUrl } from '../tests/admin-auth/test-env.mjs';

const { Client } = pg;
const scriptDir = dirname(fileURLToPath(import.meta.url));

async function setup() {
  const url = resolveTestDatabaseUrl();
  const env = { ...process.env, DATABASE_URL: url, DIRECT_URL: url };

  console.log('Creating tables in the test database from prisma/schema.prisma...');
  execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['prisma', 'db', 'push'], {
    stdio: 'inherit', env, shell: process.platform === 'win32',
  });

  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    for (const file of ['007_admin_activation.sql', '008_admin_password_reset.sql']) {
      console.log(`Applying migration ${file}...`);
      await client.query(readFileSync(join(scriptDir, '..', 'database', 'migrations', file), 'utf8'));
    }
  } finally {
    await client.end();
  }
  console.log('Test database ready.');
}

setup().catch(error => { console.error(error.message); process.exitCode = 1; });

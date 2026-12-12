// Prepares the separate TEST database only (never the team database):
//   1. creates the tables from prisma/schema.prisma (prisma db push)
//   2. applies database/migrations/007 and 008 on top (both safe to re-run)
// Usage: node scripts/setup-test-db.cjs
const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { Client } = require('pg');
const { resolveTestDatabaseUrl } = require('../tests/admin-auth/test-env.cjs');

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
      await client.query(readFileSync(join(__dirname, '..', 'database', 'migrations', file), 'utf8'));
    }
  } finally {
    await client.end();
  }
  console.log('Test database ready.');
}

setup().catch(error => { console.error(error.message); process.exitCode = 1; });

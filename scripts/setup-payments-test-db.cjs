// Prepares the separate TEST database for the payment tests (never the team database).
// Applies only SQL migrations, so tables created by other branches are left alone:
//   002  Bill.PaidAt trigger (already in the team database)
//   009  PayHere payment attempts and notifications
// Both are safe to re-run. It does NOT run `prisma db push`, which could drop
// tables that exist on other branches.
// Usage: node scripts/setup-payments-test-db.cjs
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { Client } = require('pg');
const { resolveTestDatabaseUrl } = require('../tests/payments/test-env.cjs');

async function setup() {
  const client = new Client({ connectionString: resolveTestDatabaseUrl() });
  await client.connect();
  try {
    for (const file of ['002_revenue_and_table_access.sql', '009_payhere_payment_attempts.sql']) {
      console.log(`Applying migration ${file} to the test database...`);
      await client.query(readFileSync(join(__dirname, '..', 'database', 'migrations', file), 'utf8'));
    }
  } finally {
    await client.end();
  }
  console.log('Test database ready for payment tests.');
}

setup().catch(error => { console.error(error.message); process.exitCode = 1; });

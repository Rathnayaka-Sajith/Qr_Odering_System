// READ-ONLY compatibility check before applying migration 009 to a database.
// It runs only SELECT queries inside a READ ONLY transaction and changes nothing.
//
// Usage:
//   node scripts/check-payments-db-compat.mjs test   -> the separate test database
//   node scripts/check-payments-db-compat.mjs app    -> DATABASE_URL from .env.local (the team database)
// Run it against the team database only with the project owner's approval.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import pg from 'pg';
import { resolveTestDatabaseUrl } from '../tests/payments/test-env.mjs';

const { Client } = pg;
const scriptDir = dirname(fileURLToPath(import.meta.url));

function appDatabaseUrl() {
  const file = join(scriptDir, '..', '.env.local');
  const env = existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {};
  const url = process.env.DATABASE_URL || env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set in .env.local.');
  return url;
}

const required = {
  Bill: ['BillID', 'OrderSessionID', 'FinalAmount', 'PaymentMethod', 'PaymentStatus', 'PaidAt'],
  OrderSession: ['OrderSessionID', 'SessionStatus', 'CheckoutToken', 'TableID'],
  Restaurant: ['RestaurantID', 'Name'],
  Table: ['TableID', 'RestaurantID', 'TableNumber'],
};
const enums = {
  payment_method_enum: ['CASH', 'PAYHERE'],
  payment_status_enum: ['PENDING', 'PAID', 'FAILED', 'CANCELLED', 'REFUNDED'],
  session_status_enum: ['ACTIVE', 'CHECKOUT_LOCKED', 'CANCELLED'],
};

async function main() {
  const target = process.argv[2];
  if (!['test', 'app'].includes(target)) throw new Error('Say which database: "test" or "app".');
  const client = new Client({ connectionString: target === 'test' ? resolveTestDatabaseUrl() : appDatabaseUrl() });
  await client.connect();
  const problems = [];
  const notes = [];
  try {
    await client.query('BEGIN READ ONLY');
    for (const [table, columns] of Object.entries(required)) {
      const { rows } = await client.query(
        `SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1`, [table]);
      const have = new Set(rows.map(r => r.column_name));
      if (!have.size) problems.push(`Missing table "${table}".`);
      for (const column of columns) if (have.size && !have.has(column)) problems.push(`Missing column "${table}"."${column}".`);
    }
    for (const [type, values] of Object.entries(enums)) {
      const { rows } = await client.query(
        `SELECT e.enumlabel FROM pg_type t JOIN pg_enum e ON e.enumtypid = t.oid WHERE t.typname = $1`, [type]);
      const have = new Set(rows.map(r => r.enumlabel));
      for (const value of values) if (!have.has(value)) problems.push(`Enum ${type} lacks ${value}.`);
    }
    const trigger = await client.query(`SELECT 1 FROM pg_trigger WHERE tgname = 'bill_set_paid_at'`);
    if (!trigger.rowCount) notes.push('Trigger bill_set_paid_at (migration 002) is missing. Payments still set PaidAt themselves.');
    const existing = await client.query(
      `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('PaymentAttempt', 'PaymentNotification')`);
    if (existing.rowCount) notes.push(`Already present: ${existing.rows.map(r => r.table_name).join(', ')} (009 is safe to re-run).`);
    const enumExists = await client.query(`SELECT 1 FROM pg_type WHERE typname = 'payment_attempt_status_enum'`);
    if (enumExists.rowCount) notes.push('Enum payment_attempt_status_enum already exists.');
    const bills = await client.query(`SELECT "PaymentMethod", "PaymentStatus", count(*)::int AS n FROM "Bill" GROUP BY 1, 2 ORDER BY 1, 2`);
    notes.push(`Existing bills by method/status: ${bills.rows.map(r => `${r.PaymentMethod}/${r.PaymentStatus}=${r.n}`).join(', ') || 'none'}.`);
    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
  for (const note of notes) console.log(`note: ${note}`);
  if (problems.length) {
    for (const problem of problems) console.log(`PROBLEM: ${problem}`);
    process.exitCode = 1;
  } else {
    console.log(`Compatible: migration 009 can be applied to the ${target} database.`);
  }
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });

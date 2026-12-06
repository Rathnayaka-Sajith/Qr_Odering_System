const { readFileSync } = require('node:fs');
const { Client } = require('pg');
const bcrypt = require('bcryptjs');

async function initialize() {
  const password = Buffer.from(readFileSync(0, 'utf8').trim(), 'base64').toString('utf8');
  if (password.length < 12 || Buffer.byteLength(password) > 72) {
    throw new Error('Choose at least 12 characters and at most 72 UTF-8 bytes.');
  }
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const result = await client.query(
      'UPDATE "SuperAdmin" SET "PasswordHash" = $1 WHERE "SuperAdminID" = $2 AND "PasswordHash" = $3 RETURNING "Email"',
      [await bcrypt.hash(password, 12), 'SA-001', '$2b$10$hashedpasswordsuperadmin']
    );
    if (!result.rowCount) throw new Error('The seeded account is missing or already has a different password.');
    console.log('Super-admin password configured for', result.rows[0].Email);
  } finally {
    await client.end();
  }
}

initialize().catch(error => { console.error(error.message); process.exitCode = 1; });

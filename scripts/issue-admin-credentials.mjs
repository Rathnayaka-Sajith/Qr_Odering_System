// Developer-only: creates a pending restaurant staff account with one-time
// temporary credentials. There is deliberately no web endpoint for this.
//
// Usage (from the project root):
//   node --env-file=.env.local scripts/issue-admin-credentials.mjs \
//     --restaurant <RestaurantID> --username <temporary-username> --name "<Full Name>" \
//     [--role OWNER|MANAGER|STAFF|CASHIER|KITCHEN] [--hours 72]
//
// The temporary password is printed once and only its bcrypt hash is stored.
// The staff member must activate the account (permanent email, username and
// password) on /auth/staff/setup before the credentials expire.
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';
import bcrypt from 'bcryptjs';

const { Client } = pg;

const ROLES = ['OWNER', 'MANAGER', 'STAFF', 'CASHIER', 'KITCHEN'];

function readArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 2) {
    if (!argv[i].startsWith('--') || argv[i + 1] === undefined) throw new Error(`Unexpected argument: ${argv[i]}`);
    args[argv[i].slice(2)] = argv[i + 1];
  }
  return args;
}

async function issue() {
  const args = readArgs(process.argv.slice(2));
  const restaurantId = (args.restaurant || '').trim();
  const username = (args.username || '').trim().toLowerCase();
  const name = (args.name || '').trim();
  const role = (args.role || 'MANAGER').toUpperCase();
  const hours = Number(args.hours || 72);

  if (!restaurantId || !name) throw new Error('--restaurant and --name are required.');
  if (!/^[a-z0-9._-]{3,64}$/.test(username)) {
    throw new Error('--username must be 3 to 64 characters: letters, numbers, dots, dashes or underscores.');
  }
  if (!ROLES.includes(role)) throw new Error(`--role must be one of ${ROLES.join(', ')}.`);
  if (!Number.isFinite(hours) || hours <= 0 || hours > 24 * 14) throw new Error('--hours must be between 1 and 336.');
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set.');

  const password = randomBytes(18).toString('base64url');
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const restaurant = await client.query('SELECT "Name" FROM "Restaurant" WHERE "RestaurantID" = $1', [restaurantId]);
    if (!restaurant.rowCount) throw new Error('No restaurant with that RestaurantID.');

    const adminId = randomUUID();
    const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);
    try {
      await client.query(
        `INSERT INTO "RestaurantAdmin"
           ("AdminID", "RestaurantID", "Name", "Username", "Email", "Password", "Role",
            "MustChangePassword", "Status", "TempCredentialsExpireAt")
         VALUES ($1, $2, $3, $4, NULL, $5, $6, TRUE, 'PENDING_ACTIVATION', $7)`,
        [adminId, restaurantId, name, username, await bcrypt.hash(password, 12), role, expiresAt],
      );
    } catch (error) {
      if (error.code === '23505') throw new Error('That username is already in use.');
      throw error;
    }

    try {
      await client.query(
        'INSERT INTO "AuditLog" ("id", "action", "actorId", "restaurantId", "details", "createdAt") VALUES ($1, $2, $3, $4, $5, NOW())',
        [randomUUID(), 'ADMIN_CREDENTIALS_ISSUED', 'developer-script', restaurantId, JSON.stringify({ adminId, role })],
      );
    } catch {
      console.warn('Note: audit log entry was not written (AuditLog table missing?).');
    }

    console.log(`Pending ${role} account created for ${restaurant.rows[0].Name}.`);
    console.log(`Temporary username: ${username}`);
    console.log(`Temporary password: ${password}`);
    console.log(`Expires: ${expiresAt.toISOString()}`);
    console.log('Share these privately. The password is not stored and cannot be shown again.');
  } finally {
    await client.end();
  }
}

issue().catch(error => { console.error(error.message); process.exitCode = 1; });

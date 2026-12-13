import { createRequire } from 'node:module';
import { randomBytes } from 'node:crypto';

const require = createRequire(import.meta.url);
const { resolveTestDatabaseUrl } = require('./test-env.cjs');

// Point the app's shared Prisma client at the separate test database before any route loads it.
process.env.DATABASE_URL = resolveTestDatabaseUrl();

// Test-only PayHere settings: never real credentials. Sandbox mode.
process.env.PAYHERE_MERCHANT_ID = '1299999';
process.env.PAYHERE_MERCHANT_SECRET = `test-secret-${randomBytes(16).toString('hex')}`;
process.env.APP_BASE_URL = 'https://qmenu-tests.example';
delete process.env.NEXT_PUBLIC_PAYHERE_MERCHANT_ID;
delete process.env.PAYHERE_NOTIFY_URL;
delete process.env.PAYHERE_SANDBOX;

import { createRequire } from 'node:module';
import { vi } from 'vitest';

const require = createRequire(import.meta.url);
const { resolveTestDatabaseUrl } = require('./test-env.cjs');

// Point the app's shared Prisma client at the separate test database before any route loads it.
process.env.DATABASE_URL = resolveTestDatabaseUrl();

// Test-only hashing secret for password recovery codes (never the real one).
process.env.ADMIN_RESET_CODE_SECRET = require('node:crypto').randomBytes(32).toString('hex');

// Route handlers read cookies through next/headers; tests use an in-memory browser cookie jar.
vi.mock('next/headers', async () => {
  const { cookieJar } = await import('./cookie-jar');
  return { cookies: async () => cookieJar };
});

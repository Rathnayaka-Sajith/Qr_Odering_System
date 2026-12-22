// Resolves the separate test database and refuses to continue if it could be
// the team's shared database. Same logic as tests/admin-auth/test-env.mjs on the admin branch.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

const scriptDir = dirname(fileURLToPath(import.meta.url));

function readEnvFile(name) {
  const file = join(scriptDir, '..', '..', name);
  return existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {};
}

// User, host and database name together identify a Supabase project
// (pooler hosts are shared, the user carries the project reference).
function identity(value) {
  try {
    const url = new URL(value);
    return `${decodeURIComponent(url.username)}@${url.hostname}/${url.pathname.slice(1)}`;
  } catch {
    return value;
  }
}

export function resolveTestDatabaseUrl() {
  const testEnv = readEnvFile('.env.test.local');
  const url = process.env.TEST_DATABASE_URL || testEnv.TEST_DATABASE_URL;
  if (!url) {
    throw new Error('TEST_DATABASE_URL is not set. Add it to .env.test.local (a separate Supabase project used only for tests).');
  }
  const appEnv = { ...readEnvFile('.env'), ...readEnvFile('.env.local') };
  const appUrls = [appEnv.DATABASE_URL, appEnv.DIRECT_URL].filter(Boolean);
  if (appUrls.some(value => identity(value) === identity(url))) {
    throw new Error('TEST_DATABASE_URL points at the same database as the app (.env.local). Refusing to run.');
  }
  return url;
}


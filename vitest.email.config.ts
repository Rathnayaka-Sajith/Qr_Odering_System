import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Only for `npm run test:email`: sends real emails, so it is kept out of `npm test`.
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.live.ts'],
    // Test database and in-memory cookies, exactly as in `npm test`.
    setupFiles: ['tests/admin-auth/setup.ts'],
    hookTimeout: 60_000,
    testTimeout: 30_000,
  },
});

// Database tests (Row Level Security). They need LOCAL Supabase: `npm run db:start`.
// Run with: npx vitest run -c vitest.db.config.ts
// They skip (and say so) when local Supabase is not running.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/db/**/*.test.ts'],
    // The tests share two users and run in order.
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 60_000,
  },
});

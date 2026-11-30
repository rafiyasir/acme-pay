import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: { LOG_LEVEL: 'silent' },
    projects: [
      {
        test: {
          name: 'unit',
          include: ['src/**/*.test.ts'],
          exclude: ['src/**/*.integration.test.ts'],
        },
      },
      {
        test: {
          name: 'integration',
          include: ['src/**/*.integration.test.ts'],
          setupFiles: ['test/load-env-test.ts'],
          // All files share one database, so they must not run at the same time.
          fileParallelism: false,
          // Neon sleeps when idle, so the first connection can take a while.
          testTimeout: 30_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
});

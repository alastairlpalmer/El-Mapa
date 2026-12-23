import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  reporter: 'list',
  // CI machines have no GPU. The engine start takes more than 5 seconds there.
  expect: { timeout: process.env.CI ? 30_000 : 10_000 },
  timeout: process.env.CI ? 90_000 : 30_000,
  use: { baseURL: 'http://localhost:4173', trace: 'off' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    // Mode "e2e" skips .env.production, so the tests play without the login.
    command: 'npm run build -- --mode e2e && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});

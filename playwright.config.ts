import crypto from 'node:crypto';
import type { PlaywrightTestConfig } from '@playwright/test';
import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env['E2E_PORT'] || 3200);
const baseURL = `http://localhost:${port}`;

// The admin used by the flow tests. A fresh random password per run, never stored.
process.env['E2E_ADMIN_EMAIL'] ||= 'e2e-admin@example.test';
process.env['E2E_ADMIN_PASSWORD'] ||= `E2e!${crypto.randomBytes(12).toString('base64url')}9a`;
process.env['DATABASE_URL'] ||= 'postgresql://postgres@localhost:5433/aureon_qa';

const config: PlaywrightTestConfig = defineConfig({
  testDir: './tests/e2e',
  globalSetup: './tests/e2e/global-setup.ts',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  workers: process.env['CI'] ? 1 : 2,
  // The dev server compiles each route on first visit.
  timeout: 180_000,
  expect: { timeout: 30_000 },
  reporter: process.env['CI'] ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'Mobile Chrome', use: { ...devices['Pixel 5'] } },
    { name: 'Mobile Safari', use: { ...devices['iPhone 12'] } },
  ],
  // The dev server, not `next start`: the test payment provider is refused in production.
  webServer: {
    command: `pnpm exec next dev -p ${port}`,
    url: `${baseURL}/api/health`,
    reuseExistingServer: !process.env['CI'],
    timeout: 180_000,
    env: {
      NEXT_PUBLIC_APP_URL: baseURL,
      DATABASE_URL: process.env['DATABASE_URL'],
      PAYMENT_PROVIDER: 'test',
      PAYMENT_GATEWAY_SECRET: 'e2e-only-not-a-real-secret',
    },
  },
});

export default config;

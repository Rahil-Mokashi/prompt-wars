import { defineConfig } from '@playwright/test';

/** Set E2E_PORT when 5173 is taken, and E2E_CHROME to use an installed Chrome instead of Playwright's. */
const port = process.env.E2E_PORT ?? '5173';
const executablePath = process.env.E2E_CHROME;

export default defineConfig({
  testDir: 'tests/e2e',
  use: {
    baseURL: `http://localhost:${port}`,
    ...(executablePath ? { launchOptions: { executablePath, args: ['--no-sandbox'] } } : {}),
  },
  webServer: {
    command: `npm run dev -- --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: true,
    env: { VITE_USE_MOCK: 'true' },
  },
});

import { defineConfig } from '@playwright/test';

/** Set E2E_PORT when 5173 is taken, and E2E_CHROME to use an installed Chrome instead of Playwright's. */
const port = Number(process.env.E2E_PORT ?? '5173');
const translatedPort = port + 1;
const executablePath = process.env.E2E_CHROME;
const args = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'];

const server = (serverPort: number, env: Record<string, string>, flags = '') => ({
  command: `npm run dev -- --port ${serverPort} --strictPort ${flags}`,
  url: `http://localhost:${serverPort}`,
  reuseExistingServer: true,
  env: { VITE_USE_MOCK: 'true', ...env },
});

export default defineConfig({
  testDir: 'tests/e2e',
  use: {
    viewport: { width: 390, height: 844 },
    launchOptions: executablePath ? { executablePath, args: [...args, '--no-sandbox'] } : { args },
  },
  projects: [
    {
      name: 'default',
      testMatch: 'app.spec.ts',
      use: { baseURL: `http://localhost:${port}` },
    },
    {
      // The same app with the translation switch on, so that state is tested before it ships.
      name: 'translated',
      testMatch: 'translated.spec.ts',
      use: { baseURL: `http://localhost:${translatedPort}` },
    },
    {
      // Real production builds, served with the headers from firebase.json.
      name: 'production',
      testMatch: 'offline.spec.ts',
    },
  ],
  webServer: [
    server(port, { VITE_SHOW_TRANSLATED_GUIDANCE: 'false' }),
    // Vite allows one dev server per project by default. This second one is intended, and has its
    // own dependency cache so the two never write to the same files.
    server(
      translatedPort,
      { VITE_SHOW_TRANSLATED_GUIDANCE: 'true', VITE_CACHE_DIR: 'node_modules/.vite-translated' },
      '--bypass-lock',
    ),
  ],
});

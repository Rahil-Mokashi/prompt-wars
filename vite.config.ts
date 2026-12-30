import { defineConfig } from 'vitest/config';
import { serviceWorkerPlugin } from './build/service-worker-plugin.ts';

export default defineConfig({
  plugins: [serviceWorkerPlugin()],
  // Set only by playwright.config.ts, for its second dev server.
  cacheDir: process.env.VITE_CACHE_DIR ?? 'node_modules/.vite',
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      // Browser entry points that need a real DOM/Firebase/canvas are covered by the Playwright test.
      exclude: [
        'src/main.ts',
        'src/firebase.ts',
        'src/ai/mock.ts',
        'src/utils/image.ts',
        'src/**/*.d.ts',
      ],
      thresholds: { lines: 80 },
    },
  },
});

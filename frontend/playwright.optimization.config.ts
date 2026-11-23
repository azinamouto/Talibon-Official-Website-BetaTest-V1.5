import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './test/browser',
  testMatch: ['route-performance.spec.ts', 'office-slideshow.spec.ts', 'municipal-offices.spec.ts', 'foundation.spec.ts', 'optimization.spec.ts'],
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:5196', headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || 'msedge', trace: 'retain-on-failure' },
  webServer: {
    command: 'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 5196 --strictPort',
    url: 'http://127.0.0.1:5196', reuseExistingServer: false,
  },
});

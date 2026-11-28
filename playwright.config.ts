import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  use: { baseURL: 'http://localhost:4173/mara-spielt/', locale: 'de-DE' },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  webServer: {
    command: 'export VITE_BASE=/mara-spielt/ && npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173/mara-spielt/',
    reuseExistingServer: false,
    timeout: 120_000,
  },
})

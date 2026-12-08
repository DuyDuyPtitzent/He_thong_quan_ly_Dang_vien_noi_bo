import { defineConfig, devices } from '@playwright/test'
const port = Number(process.env.E2E_FRONTEND_PORT ?? 4173)
export default defineConfig({
  testDir: './e2e',
  globalTimeout: 180_000,
  use: { baseURL: `http://127.0.0.1:${port}`, ...devices['Desktop Chrome'] },
  webServer: {
    command: `node node_modules/vite/bin/vite.js --host 127.0.0.1 --port ${port} --strictPort`,
    port,
    reuseExistingServer: false,
  },
})

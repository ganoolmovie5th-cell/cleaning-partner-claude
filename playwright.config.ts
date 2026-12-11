import { existsSync } from 'node:fs'
import { defineConfig } from '@playwright/test'

// Tes live membaca akun tes dari .env.test.local (tidak di-commit).
// Mode live hanya lewat `npm run test:live` (LIVE=1).
const live = process.env.LIVE === '1'
if (live && existsSync('.env.test.local')) process.loadEnvFile('.env.test.local')

export default defineConfig({
  testDir: 'e2e',
  webServer: live ? undefined : { command: 'npm run build && npm run preview -- --port 4399', url: 'http://localhost:4399', reuseExistingServer: false, timeout: 120000 },
  use: { baseURL: live ? process.env.LIVE_URL : 'http://localhost:4399', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: live
    ? [{ name: 'live', testMatch: /live\.spec\.ts/, use: { viewport: { width: 390, height: 844 } }, timeout: 90000 }]
    : [
        { name: 'desktop', testIgnore: /live\.spec\.ts/, use: { viewport: { width: 1280, height: 800 } } },
        { name: 'mobile', testIgnore: /live\.spec\.ts/, use: { viewport: { width: 390, height: 844 } } },
      ],
})

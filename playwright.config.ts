import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4186'

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.pw.ts',
  use: { baseURL, trace: 'retain-on-failure' },
  webServer: {
    // The interactive dev server may be running on another port.
    command: 'npm run dev -- --host 127.0.0.1 --port 4186 --strictPort --bypass-lock',
    url: baseURL,
  },
})

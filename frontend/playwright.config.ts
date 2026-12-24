import { defineConfig, devices } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4173/room-assets/'
const reportDirectory =
  'node_modules/.cache/room-booking-playwright'

export default defineConfig({
  testDir: './e2e/ui',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 45_000,
  expect: {
    timeout: 7_500,
  },
  reporter: [
    ['list'],
    [
      'html',
      {
        outputFolder: `${reportDirectory}/report`,
        open: 'never',
      },
    ],
  ],
  outputDir: `${reportDirectory}/test-results`,
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        timezoneId: 'Europe/Moscow',
      },
    },
  ],
  webServer: {
    command:
      'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort --base=/room-assets/',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
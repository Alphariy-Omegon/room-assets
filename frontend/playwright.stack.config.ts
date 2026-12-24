import { defineConfig, devices } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4173/room-assets/'
const reportDirectory =
  'node_modules/.cache/room-booking-playwright'

export default defineConfig({
  testDir: './e2e/stack',
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: 1,
  timeout: 120_000,
  expect: {
    timeout: 15_000,
  },
  reporter: [
    ['list'],
    [
      'html',
      {
        outputFolder: `${reportDirectory}/stack-report`,
        open: 'never',
      },
    ],
  ],
  outputDir: `${reportDirectory}/stack-test-results`,
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium-stack',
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
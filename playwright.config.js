// @ts-check
// Testy KKS Złotogród. Projekt działa samodzielnie: własny serwer (serve.py) na porcie 4320.
//   Z tego folderu: npm test. Z folderu nadrzędnego portfolio: npm run test:zlotogrod.
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  timeout: 30_000,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4320/',
    locale: 'pl-PL',
    timezoneId: 'Europe/Warsaw',
  },
  projects: [
    {
      name: 'mobile',
      use: {
        ...devices['Pixel 7'],
        browserName: 'chromium',
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: 'desktop',
      use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: {
    command: 'python serve.py 4320',
    url: 'http://localhost:4320/',
    reuseExistingServer: true,
  },
});

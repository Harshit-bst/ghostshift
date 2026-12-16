const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: 'browser',
  workers: 1,
  timeout: 35000,
  use: { channel: 'chromium', viewport: { width: 1360, height: 920 } },
  webServer: {
    command: 'node scripts/fixture.js',
    url: 'http://127.0.0.1:4179/',
    reuseExistingServer: false,
  },
});

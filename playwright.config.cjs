process.env.PLAYWRIGHT_BROWSERS_PATH ??= require('node:path').resolve('.browsers');
module.exports = {
  testDir: './tests/browser', workers: 1,
  use: { browserName: 'chromium', headless: true, viewport: { width: 1000, height: 700 } },
  reporter: 'list'
};

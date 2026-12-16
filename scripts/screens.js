// Render the packaged build with synthetic data only. Run after npm run package.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const { version } = require('../package.json');
(async () => {
  const browser = await chromium.launch({ channel: 'chromium' });
  try {
    const page = await browser.newPage({ viewport: { width: 1376, height: 915 } });
    await page.context().setOffline(true);
    await page.goto(pathToFileURL(path.resolve('dist', 'GhostShift-' + version, 'index.html')).href);
    await page.evaluate(() => document.fonts.ready);
    const shot = (name) => page.screenshot({ path: 'docs/' + name + '.png', fullPage: true });
    await shot('studio');
    await page.locator('#drift').check();
    await page.locator('#review').click();
    await page.locator('#row').fill('100');
    await shot('review');
    await page.getByText('Run 100 rows').click();
    await page.locator('#pause').click();
    await shot('pause');
    await page.getByText('Resume').click();
    await page.locator('#back').waitFor();
    await page.screenshot({ path: 'docs/result.png' });
    await page.locator('#back').click();
    await page.setViewportSize({ width: 390, height: 844 });
    await shot('mobile');
  } finally {
    await browser.close();
  }
})();

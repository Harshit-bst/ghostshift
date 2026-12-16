const { test, expect, chromium } = require('@playwright/test');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

// Chromium headless has no user-operated toolbar. Simulate its activeTab grant
// solely for our local fixture in a temporary copy. Never change the shipped manifest.
test('unpacked extension: record, recheck identity, explicitly fill one row, stop on navigation', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ghostshift-test-'));
  const copy = path.join(dir, 'extension');
  fs.cpSync('app', copy, { recursive: true });
  const manifest = require('../app/manifest.json');
  expect(manifest.permissions).toEqual(['activeTab', 'scripting']);
  expect(manifest.host_permissions).toBeUndefined();
  fs.writeFileSync(
    path.join(copy, 'manifest.json'),
    JSON.stringify({ ...manifest, host_permissions: ['http://127.0.0.1/*'] })
  );
  const ctx = await chromium.launchPersistentContext(path.join(dir, 'profile'), {
    channel: 'chromium',
    args: ['--disable-extensions-except=' + copy, '--load-extension=' + copy],
  });
  try {
    ctx.setDefaultTimeout(4500);
    const worker = ctx.serviceWorkers()[0] || (await ctx.waitForEvent('serviceworker'));
    const target = ctx.pages()[0];
    await target.goto('http://127.0.0.1:4179/');
    const tabId = await worker.evaluate(
      async () => (await chrome.tabs.query({ active: true, currentWindow: true }))[0].id
    );
    const ui = await ctx.newPage();
    await ui.goto(new URL('index.html?tab=' + tabId, worker.url()).href);
    await expect(ui.locator('#fields .line')).toHaveCount(4);
    await ui.locator('#record').click();
    await target.locator('#full').fill('example');
    await target.locator('#contact').fill('user@example.test');
    await target.locator('#opt').check();
    await ui.locator('#record').click();
    await expect(ui.locator('.step')).toHaveCount(3);
    await ui.locator('#editData').click();
    await ui.locator('#edit').click();
    await ui
      .locator('#csv')
      .fill('Full name,Work email,Badge\nAlex,alex@example.test,no\nPat,pat@example.test,yes');
    await ui.getByText('Apply data').click();
    await ui.locator('#review').click();
    await ui.getByText('Fill row').click();
    await expect(ui.locator('#modalError')).toContainText('Confirm');
    await target.evaluate(() => {
      const f = document.querySelector('#contact');
      f.replaceWith(f.cloneNode());
    });
    await ui.locator('#ack').check();
    await ui.getByText('Fill row').click();
    await expect(ui.locator('#notice')).toContainText('form changed');
    await expect(target.locator('#full')).toHaveValue('example');
    await ui.locator('#review').click();
    await ui.locator('#ack').check();
    await ui.getByText('Fill row').click();
    await expect(target.locator('#full')).toHaveValue('Alex');
    await expect(target.locator('#contact')).toHaveValue('alex@example.test');
    await expect(target.locator('#opt')).not.toBeChecked();
    await expect(target).toHaveTitle('GhostShift test page');
    await ui.locator('#review').click();
    await expect(ui.locator('#row')).toHaveValue('2');
    await target.reload();
    await ui.locator('#ack').check();
    await ui.getByText('Fill row').click();
    await expect(ui.locator('#notice')).toContainText('Connection unavailable');
    await expect(target.locator('#full')).toHaveValue('');
  } finally {
    await ctx.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

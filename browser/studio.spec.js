const { test, expect } = require('@playwright/test');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');
const url = pathToFileURL(path.resolve('app/index.html')).href;
const click = (p, name) => p.getByRole('button', { name, exact: true }).click();
test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(5000);
  await page.context().setOffline(true);
  await page.goto(url);
});
test('offline demo: changed ID, 100 rows, pause/resume and report', async ({ page: p }) => {
  await p.locator('#drift').check();
  await click(p, 'Review run');
  await expect(p.locator('#body')).toContainText('matched by label: Work email');
  await p.locator('#row').fill('100');
  await expect(p.locator('#values')).toContainText('Theo Rao');
  await click(p, 'Run 100 rows');
  await click(p, 'Pause');
  const n = await p.locator('#progress').getAttribute('value');
  await expect(p.locator('#runTitle')).toContainText('Paused');
  await expect(p.locator('#progress')).toHaveAttribute('value', n);
  await click(p, 'Resume');
  await expect(p.locator('#runTitle')).toContainText('Complete · 100', { timeout: 20000 });
  await expect(p.locator('#full')).toHaveValue('Theo Rao');
  const download = p.waitForEvent('download');
  await click(p, 'Save report');
  const raw = fs.readFileSync(await (await download).path(), 'utf8');
  expect(JSON.parse(raw).entries).toHaveLength(100);
  expect(raw).not.toContain('Theo');
});
test('record coalesces edits, maps columns and saves no example values', async ({ page: p }) => {
  await click(p, 'Record new');
  await p.locator('#full').fill('draft');
  await p.locator('#full').fill('Do not save this');
  await p.locator('#dept').press('d');
  await click(p, 'Stop recording');
  await expect(p.locator('.step')).toHaveCount(2);
  await click(p, 'Workflow file');
  const file = p.waitForEvent('download');
  await click(p, 'Save workflow');
  const raw = fs.readFileSync(await (await file).path(), 'utf8');
  expect(raw).not.toContain('Do not save this');
  expect(JSON.parse(raw).steps.map((s) => s.column)).toEqual(['Full name', 'Department']);
  await click(p, 'Remove Full name');
  await click(p, 'Workflow file');
  await p
    .locator('#flowFile')
    .setInputFiles({ name: 'steps.json', mimeType: 'application/json', buffer: Buffer.from(raw) });
  await expect(p.locator('.step')).toHaveCount(2);
});
test('malformed CSV preserves original table and a bad last row blocks replay', async ({ page: p }) => {
  await click(p, 'Edit data');
  await click(p, 'Edit CSV');
  await p.locator('#csv').fill('Full name,Work email\none');
  await click(p, 'Apply data');
  await expect(p.locator('#modalError')).toContainText('needs 2');
  await click(p, 'Cancel');
  await expect(p.locator('#table tbody tr')).toHaveCount(100);
  await click(p, 'Edit CSV');
  await p
    .locator('#csv')
    .fill(
      'Full name,Work email,Department,Location,Start date\nNew,n@example.test,Design,Pune,2026-12-30\nSecond,wrong,Design,Pune,2026-12-30'
    );
  await click(p, 'Apply data');
  await click(p, 'Review run');
  await expect(p.locator('#body')).toContainText('Row 2');
  await expect(p.locator('#full')).toHaveValue('Aarav Shah');
});
test('stop keeps a partial report', async ({ page: p }) => {
  await click(p, 'Review run');
  await click(p, 'Run 100 rows');
  await click(p, 'Stop');
  await expect(p.locator('#runTitle')).toContainText('Stopped');
});
test('narrow display and escaped data', async ({ page: p }) => {
  await p.setViewportSize({ width: 375, height: 812 });
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await click(p, 'Edit data');
  await click(p, 'Edit CSV');
  await p.locator('#csv').fill('Full name\n<b>literal</b>');
  await click(p, 'Apply data');
  await click(p, 'Edit data');
  await expect(p.locator('tbody')).toContainText('<b>literal</b>');
  await expect(p.locator('tbody b')).toHaveCount(0);
});
test('extension lab presents unique recovery and ambiguous refusal using the same field scanner', async ({
  page: p,
}) => {
  await p.goto(new URL('lab.html', url).href);
  for (const script of ['core.js', 'page.js']) await p.addScriptTag({ path: 'app/' + script });
  const before = await p.evaluate(() => GSPage.dispatch('scan').find((f) => f.id === 'mail'));
  await click(p, 'New ID');
  expect(await p.evaluate((s) => GS.match(s, GSPage.dispatch('scan')).recovered, before)).toBe(true);
  await click(p, 'Two labels');
  expect(await p.evaluate((s) => GS.match(s, GSPage.dispatch('scan')).error, before)).toBe(
    'Ambiguous field'
  );
});

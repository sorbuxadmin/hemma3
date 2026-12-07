const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');

const base = process.env.EDU_PREVIEW_URL || 'http://localhost';
const deployed = Boolean(process.env.EDU_PREVIEW_URL);

test('acceptance site identifies its revision and opens all subjects in demo isolation', async ({ page }) => {
  const unexpected = [];
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== base) {
      unexpected.push(url.href);
      return route.abort();
    }
    if (deployed) return route.continue();
    const file = url.pathname === '/' ? '/index.html' : url.pathname;
    const type = { html: 'text/html', js: 'application/javascript', mjs: 'application/javascript', css: 'text/css', json: 'application/json' }[file.split('.').pop()];
    try {
      return route.fulfill({ contentType: type, body: readFileSync('edu-preview-dist' + file) });
    } catch {
      return route.fulfill({ status: 404 });
    }
  });

  await page.setViewportSize({ width: 390, height: 844 });
  const response = await page.goto(base + '/');
  expect(response.status()).toBe(200);
  if (deployed) {
    expect(response.headers()['content-security-policy']).toContain("connect-src 'self'");
    expect(response.headers()['x-robots-tag']).toContain('noindex');
  }
  await expect(page.getByRole('heading', { name: 'Välj ett ämne' })).toBeVisible();
  await expect(page.locator('.subject')).toHaveCount(3);
  const manifest = await page.evaluate(() => fetch('/revision.json', { cache: 'no-store' }).then(r => r.json()));
  expect(manifest.source).toMatch(/^[a-f0-9]{40}$/);
  if (process.env.EDU_PREVIEW_SOURCE) expect(manifest.source).toBe(process.env.EDU_PREVIEW_SOURCE);
  await expect(page.locator('footer')).toContainText(manifest.source.slice(0, 12));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.setViewportSize({ width: 844, height: 390 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  for (const [name, badge, ready] of [
    ['Geometri', 'LIVE', '#memoryStatus'],
    ['Algebra', 'LIVE', '#memory'],
    ['EDU INPUT', 'PRE-PROD', '#title']
  ]) {
    const open = page.getByRole('link', { name: 'Öppna ' + name });
    await expect(open.locator('..').getByText(badge, { exact: true })).toBeVisible();
    await open.click();
    await expect(page.locator(ready)).toContainText(name === 'EDU INPUT' ? 'Amerikanska inbördeskriget' : 'Kunskapsminne aktivt');
    expect(await page.evaluate(() => window.EDUDemo.active && window.EDUDemo.valid && !window.supabase)).toBe(true);
    if (name === 'EDU INPUT') {
      await page.getByRole('button', { name: 'Flashcards', exact: true }).click();
      await page.getByRole('button', { name: 'Visa svar' }).click();
      await page.getByRole('button', { name: 'Jag kom ihåg' }).click();
      await expect(page.locator('#progress')).toContainText('Flashcards: 1');
      await page.reload();
      await expect(page.locator('#progress')).toContainText('Flashcards: 1');
      await page.locator('#home').click();
    } else await page.locator('#eduHome').click();
    await expect(page.getByRole('heading', { name: 'Välj ett ämne' })).toBeVisible();
  }

  for (const subject of ['geometri', 'algebra', 'edu-input']) {
    await page.goto(base + '/' + subject + '.html');
    expect(await page.evaluate(() => window.EDUDemo.active && !window.EDUDemo.valid && !window.supabase)).toBe(true);
  }
  expect(unexpected).toEqual([]);
  expect(errors).toEqual([]);
});

const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');

const base = process.env.EDU_PREVIEW_URL || 'http://localhost';
const deployed = Boolean(process.env.EDU_PREVIEW_URL);

test('acceptance site identifies its revision and opens all subjects in demo isolation', async ({ page }, testInfo) => {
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
    const type = { html: 'text/html', js: 'application/javascript', mjs: 'application/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml' }[file.split('.').pop()];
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
  await expect.poll(() => page.locator('.subject img').evaluateAll(images => images.every(image => image.naturalWidth > 0))).toBe(true);
  await expect(page.locator('.progress-note')).toHaveText(Array(3).fill('Ingen demoaktivitet än'));
  const manifest = await page.evaluate(() => fetch('/revision.json', { cache: 'no-store' }).then(r => r.json()));
  expect(manifest.source).toMatch(/^[a-f0-9]{40}$/);
  if (process.env.EDU_PREVIEW_SOURCE) expect(manifest.source).toBe(process.env.EDU_PREVIEW_SOURCE);
  await expect(page.locator('footer')).toContainText(manifest.source.slice(0, 12));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({path: testInfo.outputPath('lx-home-mobile.png'), fullPage: true});
  await page.setViewportSize({ width: 844, height: 390 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.screenshot({path: testInfo.outputPath('lx-home-landscape.png')});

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
      await page.setViewportSize({ width: 390, height: 844 });
      await page.locator('.section-hero').screenshot({path: testInfo.outputPath('lx-study-intro.png')});
      await page.getByRole('link', { name: /^Förstå/ }).click();
      const atlas = page.locator('.atlas-overview');
      await expect(atlas.getByRole('img')).toBeVisible();
      await expect.poll(() => atlas.getByRole('img').evaluate(image => image.naturalWidth)).toBeGreaterThan(800);
      await atlas.getByText('Läs textalternativ och källor').click();
      await expect(atlas.getByText('Vad kartan visar')).toBeVisible();
      await expect(atlas.locator('details')).toContainText('Delaware, Maryland, Kentucky och Missouri');
      await atlas.getByText('Läs textalternativ och källor').click();
      await page.getByRole('button', { name: 'Förstora', exact: true }).click();
      const zoom = page.getByRole('dialog');
      await zoom.getByRole('button', { name: 'Förstora detaljer' }).click();
      await expect.poll(() => zoom.locator('.atlas-scroll').evaluate(panel => panel.scrollWidth > panel.clientWidth)).toBe(true);
      await zoom.getByRole('button', { name: 'Visa hela bilden' }).click();
      await expect.poll(() => zoom.locator('.atlas-scroll').evaluate(panel => panel.scrollWidth <= panel.clientWidth)).toBe(true);
      await zoom.getByRole('button', { name: 'Stäng förstoring' }).click();
      await page.getByRole('button', { name: 'Tidslinje', exact: true }).click();
      await page.getByRole('button', { name: '1863', exact: true }).click();
      await expect(page.locator('.visual-card')).toContainText('Frigörelse och vändpunkter');
      await page.getByRole('button', { name: 'Illustrerad kunskapsöversikt', exact: true }).click();
      await page.locator('#overview').screenshot({path: testInfo.outputPath('lx-infographic.png')});
      await page.locator('#section-back').click();
      await page.locator('#cards').click();
      await page.getByRole('button', { name: /^Visa svar/ }).click();
      await page.locator('#activity').screenshot({path: testInfo.outputPath('lx-flashcards.png')});
      await page.getByRole('button', { name: 'Jag kom ihåg' }).click();
      await expect(page.locator('#progress')).toContainText('Flashcards: 1');
      await page.reload();
      await expect(page.locator('#progress')).toContainText('Flashcards: 1');
      await page.locator('#home').click();
      await expect(page.locator('.progress-note').last()).toHaveText('Flashcards övade: 1');
      await expect(page.getByRole('link', { name: 'Fortsätt med EDU INPUT' })).toHaveAttribute('href', /#train$/);
    } else await page.locator('#eduHome').click();
    await expect(page.getByRole('heading', { name: 'Välj ett ämne' })).toBeVisible();
  }

  await page.getByRole('link',{name:'Min EDU · demo'}).click();
  await expect(page.getByRole('heading',{name:'Min EDU'})).toBeVisible();
  await expect(page.getByRole('link',{name:/Studieavsnitt/})).toBeVisible();
  await page.getByRole('button', {name:'Min progression'}).click();
  await expect(page.getByRole('heading', {name:'Min progression'})).toBeVisible();
  await expect(page.getByText(/usa inbordeskrig.*1 kort/)).toBeVisible();
  await expect(page.getByRole('link', {name:'Fortsätt träna'})).toHaveAttribute('href', /section=usa-inbordeskrig.*#train$/);
  await expect(page.getByRole('link', {name:'Repetera'})).toHaveAttribute('href', /section=usa-inbordeskrig.*#repeat$/);
  await page.getByRole('button', {name:'EDU Admin'}).click();
  await page.getByRole('button', {name:'Exempelanvändare (demo)'}).click();
  await expect(page.getByRole('heading', {name:'Exempelanvändare (demo)'})).toBeVisible();
  await expect(page.getByText(/Omkrets.*2 övningar/)).toBeVisible();
  await page.getByRole('link',{name:/Till Hemma/}).click();
  await expect(page.getByRole('heading',{name:'Välj ett ämne'})).toBeVisible();
  for (const subject of ['geometri', 'algebra', 'edu-input']) {
    await page.goto(base + '/' + subject + '.html');
    expect(await page.evaluate(() => window.EDUDemo.active && !window.EDUDemo.valid && !window.supabase)).toBe(true);
  }

  expect(unexpected).toEqual([]);
  expect(errors).toEqual([]);
});

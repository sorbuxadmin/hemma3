const {test, expect} = require('@playwright/test');
const {readFileSync} = require('node:fs');

test('standalone resume detects a revision and never reloads a draft or changes session storage', async ({page}) => {
  const current = JSON.parse(readFileSync('hemma-release.json','utf8')).revision;
  const parts = current.split('.').map(Number);
  const next = [parts[0],parts[1],parts[2]+1].join('.');
  let manifest = current;
  const checks = new Set();
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'standalone', {value:true});
    if (!localStorage.getItem('hemma3-auth')) localStorage.setItem('hemma3-auth', 'synthetic-session');
  });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    const file = url.pathname.endsWith('/') ? 'index.html' : url.pathname.split('/').pop();
    if (file === 'hemma-release.json') {
      checks.add(url.searchParams.get('_check'));
      return route.fulfill({json:{revision:manifest}});
    }
    const type = {html:'text/html',js:'application/javascript',css:'text/css'}[file.split('.').pop()];
    if (!type || url.hostname !== 'localhost') return route.abort();
    let body = readFileSync('edu-preview-dist/hemma-lab/' + file, 'utf8');
    if (file === 'index.html' && url.searchParams.has('_hemma')) {
      body = body.replace('name="hemma-revision" content="' + current + '"', 'name="hemma-revision" content="' + next + '"');
    }
    return route.fulfill({contentType:type,body});
  });
  await page.clock.install();
  await page.goto('http://localhost/hemma-lab/');
  const update = page.getByRole('button',{name:'Uppdatera',exact:true});
  await expect(page.getByRole('heading',{name:'Snabbregistrera'})).toBeVisible();
  await expect(update).toBeHidden();
  await expect.poll(() => checks.size).toBe(1);
  manifest = next;
  await page.clock.fastForward(1600);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  await expect(update).toBeVisible();
  const original = page.url();
  await page.locator('#taskTitle').fill('Osparad');
  await update.click();
  await expect(page.locator('#hemmaUpdateStatus')).toContainText('Spara');
  await expect(page.locator('#taskTitle')).toHaveValue('Osparad');
  expect(page.url()).toBe(original);
  await page.locator('#taskTitle').clear();
  await update.click();
  await expect.poll(() => new URL(page.url()).searchParams.get('_hemma')?.startsWith(next + '-')).toBe(true);
  expect(new URL(page.url()).searchParams.get('demo')).toBe(new URL(original).searchParams.get('demo'));
  await expect(update).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('hemma3-auth'))).toBe('synthetic-session');
  expect(checks.size).toBe(3);
});

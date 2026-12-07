const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');

const url = 'http://localhost/edu-input.html';
const demo = (Date.now() + 3600000) + '.' + 'd'.repeat(32);

async function fixture(page, authScript) {
  await page.route('**/*', route => {
    const request = new URL(route.request().url());
    if (request.hostname === 'localhost') {
      const file = request.pathname.slice(1);
      const contentType = { html: 'text/html', mjs: 'application/javascript', js: 'application/javascript', json: 'application/json', css: 'text/css', svg: 'image/svg+xml' }[file.split('.').pop()];
      if (contentType) return route.fulfill({ contentType, body: readFileSync(file, 'utf8') });
    }
    if (authScript && request.hostname === 'cdn.jsdelivr.net') {
      return route.fulfill({ contentType: 'application/javascript', body: authScript });
    }
    return route.abort();
  });
}

test('pilot preview is gated, mobile layout works, and quiz and cards survive reload', async ({ page }) => {
  await fixture(page);
  await page.goto(url + '?demo=' + demo);
  await expect(page.locator('#status')).toContainText('Inga granskade');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url + '?preview=1&demo=' + demo);
  await expect(page.locator('#title')).toHaveText('Amerikanska inbördeskriget');
  await expect(page.locator('#basis')).toContainText('Allmänkunskap');
  await expect(page.locator('#timeline > li')).toHaveCount(4);
  const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  expect(await noOverflow()).toBe(true);
  await page.locator('#cards').click();
  await page.getByRole('button', { name: /^Visa svar/ }).click();
  await page.getByRole('button', { name: 'Jag kom ihåg' }).click();
  await expect(page.locator('#progress')).toContainText('Flashcards: 1');
  for (const size of [10, 30]) {
    await page.setViewportSize(size === 10 ? { width: 390, height: 844 } : { width: 844, height: 390 });
    await page.locator(size === 10 ? '#short' : '#long').click();
    expect(await noOverflow()).toBe(true);
    for (let i = 1; i <= size; i++) {
      await expect(page.locator('#activity h4')).toHaveText('Fråga ' + i + ' av ' + size);
      await page.locator('.choices button').first().click();
      await expect(page.locator('[aria-live="polite"] p').first()).not.toBeEmpty();
      await page.getByRole('button', { name: i === size ? 'Visa resultat' : 'Nästa fråga' }).click();
    }
    await expect(page.locator('#activity h4')).toHaveText('Quiz klart');
  }
  await expect(page.locator('#progress')).toContainText('Sparade quiz: 2');
  await page.reload();
  await expect(page.locator('#progress')).toContainText('Sparade quiz: 2 · Flashcards: 1');
});

test('same Auth storage key, RPC persistence and no result bleed on account change', async ({ page }) => {
  await fixture(page, `
    window.session = {user:{id:'student-a'}};
    window.calls = [];
    window.supabase = {createClient:(_,__,config)=>{
      window.storageKey = config.auth.storageKey;
      return {
        auth: {
          getSession:async()=>({data:{session:window.session}}),
          onAuthStateChange: fn=>{window.change=fn}
        },
        rpc: async (name,args)=>{
          window.calls.push(name);
          const events = JSON.parse(sessionStorage.getItem('mock-server') || '[]');
          if (args.p_id && !events.some(e=>e.id===args.p_id)){
            events.unshift({id:args.p_id,section:args.p_moment,at:'2026-12-07',payload:args.p_payload});
            sessionStorage.setItem('mock-server', JSON.stringify(events));
          }
          return {data:events};
        }
      };
    }};
  `);
  await page.goto(url + '?preview=1');
  await page.locator('#cards').click();
  await page.getByRole('button', { name: /^Visa svar/ }).click();
  await page.getByRole('button', { name: 'Öva igen' }).click();
  await expect(page.locator('#progress')).toContainText('Flashcards: 1');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator('#progress')).toContainText('Flashcards: 1');
  expect(await page.evaluate(() => ({ key: window.storageKey, calls: window.calls }))).toEqual({
    key: 'hemma3-auth', calls: ['edu_input_events']
  });
  await page.evaluate(() => { window.session = { user: { id: 'student-b' } }; window.change('SIGNED_IN', window.session); });
  await expect(page.locator('#section')).toBeHidden();
  await expect(page.locator('#progress')).toBeEmpty();
});

test('flashcards support swipe, accessible navigation and practice of uncertain cards', async ({ page }) => {
  await fixture(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url + '?preview=1&demo=' + demo);
  await expect(page.locator('#overview .causes > li')).toHaveCount(3);
  await expect(page.locator('#overview .comparison > article')).toHaveCount(2);
  await page.locator('#cards').click();
  const face = page.locator('.flash-card');
  const bounds = await face.boundingBox();
  await page.mouse.move(bounds.x + bounds.width * .76, bounds.y + bounds.height / 2);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width * .22, bounds.y + bounds.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator('#activity h4')).toHaveText('Kort 2 av 6');
  await face.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('button', { name: 'Visa kort 1' })).toHaveAttribute('aria-current', 'true');
  await face.press('Enter');
  await expect(face).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('button', { name: 'Öva igen', exact: true }).click();
  await expect(page.locator('#activity [role=status]')).toHaveText('Markerat för repetition.');
  for (let i = 0; i < 5; i++) {
    await face.click();
    await page.getByRole('button', { name: 'Jag kom ihåg', exact: true }).click();
  }
  await page.getByRole('button', { name: 'Repetera osäkra begrepp' }).click();
  await expect(page.locator('#activity h4')).toHaveText('Kort 1 av 1');
});

test('demo resumes a quiz after reload and gives immediate accessible feedback', async ({ page }) => {
  await fixture(page);
  await page.goto(url + '?preview=1&demo=' + demo);
  await page.locator('#short').click();
  await page.locator('.choices button').first().click();
  await expect(page.getByRole('progressbar', { name: 'Besvarade frågor' })).toHaveAttribute('value', '1');
  await expect(page.locator('.feedback p').first()).not.toBeEmpty();
  await page.reload();
  await expect(page.locator('#short')).toContainText('Fortsätt Quick 10');
  await page.locator('#short').click();
  await expect(page.locator('#activity h4')).toHaveText('Fråga 2 av 10');
});

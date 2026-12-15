const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');

const base = process.env.HEMMA_LAB_URL || 'http://localhost';
const deployed = Boolean(process.env.HEMMA_LAB_URL);
const mime = {html:'text/html',js:'application/javascript',mjs:'application/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml'};

async function lab(page) {
  const external = [];
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.context().route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== base) {
      external.push(url.origin);
      return route.abort();
    }
    if (deployed) return route.continue();
    if (!url.pathname.startsWith('/hemma-lab/')) return route.abort();
    const file = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
    try {
      return route.fulfill({contentType:mime[file.split('.').pop()], body:readFileSync('edu-preview-dist' + file)});
    } catch {
      return route.fulfill({status:404});
    }
  });
  const response = await page.goto(base + '/hemma-lab/');
  expect(response.status()).toBe(200);
  if (deployed) {
    expect(response.headers()['content-security-policy']).toContain("connect-src 'self'");
    expect(response.headers()['x-robots-tag']).toContain('noindex');
  }
  await expect(page.getByRole('heading', {name:'Snabbregistrera'})).toBeVisible();
  return {external, errors};
}

const nav = (page, name) => page.getByRole('navigation', {name:'Huvudnavigation'}).getByRole('button', {name,exact:true});
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

test('both adults can share one task from a family inbox entry', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  const audit = await lab(page);
  await expect(page.getByRole('heading', {name:/^Hej,/})).toHaveCount(0);
  await page.getByRole('button',{name:/^Agenda · \d+$/}).click();
  await expect(page.locator('[data-view="agenda"]')).toHaveAttribute('aria-pressed','true');
  await page.locator('[data-view="all"]').click();
  await nav(page,'Familj').click();
  const inbox = page.getByRole('region',{name:'Info från skola/förskola'});
  const entry = inbox.getByRole('article').filter({hasText:'Utflykt med klassen'});
  await expect(inbox.getByRole('article')).toHaveCount(4);
  await expect(inbox).toContainText('Lou · Pysslingen');
  await entry.getByRole('button',{name:'Skapa uppgift'}).click();
  const dialog = page.getByRole('dialog',{name:'Ny gemensam uppgift'});
  await expect(dialog.getByLabel('Titel')).toHaveValue('Packa matsäck till Charlie');
  await dialog.getByLabel('Titel').fill('Förbered matsäck');
  await dialog.getByRole('button',{name:'Skapa gemensam uppgift'}).click();
  await expect(entry.getByRole('status')).toHaveText('Gemensam uppgift skapad');

  await page.locator('#username').click();
  await page.getByRole('button',{name:'Robin',exact:true}).click();
  await nav(page,'Familj').click();
  await expect(inbox.getByRole('article')).toHaveCount(4);
  await expect(entry.getByRole('button',{name:'Skapa uppgift'})).toHaveCount(0);
  await nav(page,'Uppgifter').click();
  const task = page.locator('#deadlineTasks .task').filter({hasText:'Förbered matsäck'});
  await expect(task).toHaveCount(1);
  await task.getByRole('button',{name:'Visa underlag'}).click();
  await expect(entry.getByRole('heading')).toBeFocused();
  await nav(page,'Uppgifter').click();
  await task.getByRole('checkbox',{name:'Förbered matsäck'}).click();
  await nav(page,'Familj').click();
  await expect(entry.getByRole('status')).toHaveText('Uppgiften är klar');

  await page.locator('#username').click();
  await page.getByRole('button',{name:'Charlie',exact:true}).click();
  await nav(page,'Familj').click();
  await expect(inbox).toHaveCount(0);
  await expect(page.getByText('Förbered matsäck')).toHaveCount(0);
  await nav(page,'Mer').click();
  await page.getByRole('button',{name:'Byt till vuxenvy'}).click();
  await nav(page,'Familj').click();
  await expect(entry.getByRole('status')).toHaveText('Uppgiften är klar');
  expect(audit.external).toEqual([]);
  expect(audit.errors).toEqual([]);
});

test('LAB exercise covers navigation, personal and family data, role switching and EDU return', async ({page}, testInfo) => {
  await page.setViewportSize({width:390,height:844});
  const audit = await lab(page);
  const manifest = await page.evaluate(() => fetch('./revision.json').then(response => response.json()));
  expect(manifest.environment).toBe('HEMMA LAB');
  expect(manifest.source).toMatch(/^[a-f0-9]{40}$/);
  if (process.env.HEMMA_LAB_SOURCE) expect(manifest.source).toBe(process.env.HEMMA_LAB_SOURCE);
  expect(await noOverflow(page)).toBe(true);
  await page.screenshot({path:testInfo.outputPath('hemma-lab-mobile.png')});
  await expect(page.getByRole('button', {name:'+ Ny uppgift',exact:true})).toHaveCount(0);
  await expect(page.getByRole('link',{name:'Min EDU',exact:true})).toHaveCount(0);
  await page.locator('#taskTitle').click();
  await expect(page.locator('#taskTitle')).toBeFocused();
  await page.locator('#taskTitle').fill('Min syntetiska privata uppgift');
  await page.locator('#privateToggle').check();
  await page.getByRole('button', {name:'Lägg till uppgift'}).click();
  await expect(page.locator('#taskTitle')).toHaveValue('');
  await expect(page.locator('#hubQuickStatus')).toHaveText('Uppgift tillagd.');

  await nav(page,'Uppgifter').click();
  await expect(nav(page,'Uppgifter')).toHaveAttribute('aria-current','page');
  await page.locator('#privateSummary').click();
  await expect(page.locator('#privateTasks')).toContainText('Min syntetiska privata uppgift');
  await page.getByRole('button', {name:'Filtrering'}).click();
  await page.locator('#filterCategory').selectOption('4');
  await expect(page.locator('#sharedTasks')).toContainText('Köp tvättmedel');
  await expect(page.locator('#sharedTasks')).not.toContainText('Sortera förrådet');
  await page.locator('#resetFilters').click();

  await nav(page,'Familj').click();
  await expect(page.locator('#hubFamily')).toContainText('Sortera förrådet');
  await expect(page.locator('#hubFamily')).not.toContainText(/Planera överraskning|Förbered present|syntetiska privata/);
  await page.setViewportSize({width:844,height:390});
  expect(await noOverflow(page)).toBe(true);
  await page.screenshot({path:testInfo.outputPath('hemma-lab-landscape.png')});

  await nav(page,'Moduler').click();
  const adultDemo = new URL(await page.getByRole('link',{name:'Öppna Min EDU'}).getAttribute('href')).searchParams.get('demo');
  await page.getByRole('link',{name:'Öppna Min EDU'}).click();
  await expect(page.getByRole('heading',{name:'Min EDU'})).toBeVisible();
  await page.getByRole('link',{name:/Studieavsnitt/}).click();
  await expect(page.getByRole('heading',{name:'Amerikanska inbördeskriget'})).toBeVisible();
  await page.goBack();
  await page.getByRole('link',{name:/Till Hemma/}).click();
  await expect(page.getByRole('heading',{name:'Snabbregistrera'})).toBeVisible();

  await nav(page,'Moduler').click();
  const popup = page.waitForEvent('popup');
  await page.getByRole('link',{name:/Så fungerar EDU/}).click();
  const guide = await popup;
  await expect(guide.getByRole('link',{name:'Till Hemma'})).toHaveAttribute('href', /demo=/);
  await expect(guide.getByRole('link',{name:/geometri/i})).toHaveAttribute('href', /geometri\.html\?demo=/);
  await guide.close();

  await nav(page,'Mer').click();
  await page.getByRole('button',{name:'Öppna administration'}).click();
  await expect(page.locator('#adminDialog')).toBeVisible();
  await expect(page.locator('#adminPeople')).toContainText('Charlie');
  await page.screenshot({path:testInfo.outputPath('hemma-lab-admin.png')});
  await page.locator('#adminClose').click();
  await page.getByRole('button',{name:'Min profil',exact:true}).click();
  await page.getByRole('button',{name:'Robin',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Snabbregistrera'})).toBeVisible();
  await nav(page,'Uppgifter').click();
  await page.locator('#privateSummary').click();
  await expect(page.locator('#privateTasks')).toContainText('Förbered present');
  await expect(page.locator('#privateTasks')).not.toContainText('Min syntetiska privata uppgift');
  await page.locator('#username').click();
  await page.getByRole('button',{name:'Charlie',exact:true}).click();
  await expect(page.locator('#childView')).toBeVisible();
  await expect(page.getByRole('checkbox',{name:'Sortera förrådet'})).toBeVisible();
  await page.getByRole('checkbox',{name:'Sortera förrådet'}).check();
  await expect(page.getByRole('checkbox',{name:'Sortera förrådet'})).toBeChecked();
  await nav(page,'Moduler').click();
  const childDemo = new URL(await page.getByRole('link',{name:'Öppna Min EDU'}).getAttribute('href')).searchParams.get('demo');
  expect(childDemo).not.toBe(adultDemo);
  await page.getByRole('link',{name:'Öppna Min EDU'}).click();
  await page.getByRole('link',{name:/Till Hemma/}).click();
  await expect(page.locator('#childView')).toBeVisible();
  await nav(page,'Mer').click();
  await expect(page.getByRole('button',{name:'Öppna administration'})).toHaveCount(0);
  await page.getByRole('button',{name:'Byt till vuxenvy'}).click();

  await page.setViewportSize({width:1366,height:900});
  await expect(page.getByRole('heading',{name:'Snabbregistrera'})).toBeVisible();
  expect(await noOverflow(page)).toBe(true);
  await page.screenshot({path:testInfo.outputPath('hemma-lab-desktop.png')});
  expect(audit).toEqual({external:[],errors:[]});
});

test('today, tasks, family and navigation pass accessibility smoke', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await lab(page);
  await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
  for (const view of ['Idag','Uppgifter','Familj','Moduler','Mer']) {
    await nav(page,view).press('Enter');
    await expect(nav(page,view)).toHaveAttribute('aria-current','page');
    const result = await page.evaluate(() => window.axe.run({
      runOnly: { type:'tag', values:['wcag2a','wcag2aa','wcag21a','wcag21aa'] },
    }));
    expect(result.violations.map(({id,nodes})=>[id,nodes.map(node=>node.target)]), view).toEqual([]);
  }
});

test.describe('mobile app shell', () => {
  test.use({hasTouch:true, isMobile:true});

  test('only the content scrolls and a keyboard resize keeps the form reachable', async ({page}, testInfo) => {
    await page.setViewportSize({width:390,height:844});
    await page.addInitScript(() => Object.defineProperty(navigator,'standalone',{value:true}));
    await lab(page);

    for (const [width,height] of [[390,844],[932,430]]) {
      await page.setViewportSize({width,height});
      await nav(page,'Uppgifter').click();
      const bounds = () => page.evaluate(() => {
        const main = document.querySelector('body > main');
        const header = document.querySelector('body > header').getBoundingClientRect();
        const nav = document.getElementById('hubNav').getBoundingClientRect();
        return {
          header:header.top, nav:nav.bottom, rootX:window.scrollX, rootY:window.scrollY,
          mainX:main.scrollLeft, mainY:main.scrollTop, width:document.documentElement.scrollWidth,
          viewport:document.documentElement.clientWidth, color:getComputedStyle(document.querySelector('body > header')).backgroundColor,
        };
      });
      const start = await bounds();
      expect(start.color).toBe('rgb(23, 62, 53)');
      expect(start.width).toBe(start.viewport);
      await page.locator('body > main').evaluate(main => main.scrollTo(120,500));
      const scrolled = await bounds();
      expect(scrolled.mainY).toBeGreaterThan(0);
      expect(scrolled).toMatchObject({header:start.header,nav:start.nav,rootX:0,rootY:0,mainX:0});
      await nav(page,'Idag').click();
      expect((await bounds()).mainY).toBe(0);
      await page.screenshot({path:testInfo.outputPath(width < 400 ? 'hemma-lab-shell-portrait.png' : 'hemma-lab-shell-landscape.png')});
    }

    await page.setViewportSize({width:390,height:844});
    const title = page.locator('#taskTitle');
    await title.fill('Osparad text vid tangentbord');
    await page.evaluate(() => {
      Object.defineProperty(visualViewport,'height',{configurable:true,value:460});
      visualViewport.dispatchEvent(new Event('resize'));
    });
    await expect.poll(() => page.evaluate(() => Math.round(document.body.getBoundingClientRect().height))).toBe(460);
    await expect(title).toHaveValue('Osparad text vid tangentbord');
    await title.blur();
    await expect.poll(() => page.evaluate(() => Math.round(document.body.getBoundingClientRect().height))).toBe(844);
  });
});

const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');

const pageUrl = 'http://localhost/index.html';
const pageHtml = readFileSync('index.html', 'utf8');

function hubAsset(route) {
  const match = new URL(route.request().url()).origin.concat(new URL(route.request().url()).pathname).match(/^http:\/\/localhost\/(hemma-(?:hub|update)\.(css|js))$/);
  if (!match) return route.abort();
  return route.fulfill({ contentType: match[2] === 'css' ? 'text/css' : 'application/javascript', body: readFileSync(match[1]) });
}

test('adult creates, reveals, edits and clears notes and manages Topics', async ({ page }) => {
  const token = (Date.now() + 3600000) + '.' + 'c'.repeat(32);
  await page.route('**/*', route => route.request().url().startsWith(pageUrl)
    ? route.fulfill({ contentType: 'text/html', body: pageHtml })
    : hubAsset(route));
  await page.goto(pageUrl + '?demo=' + token);
  await page.getByRole('button', { name: 'Uppgifter', exact: true }).click();
  await page.locator('#taskTitle').fill('Testuppgift');
  await page.locator('#newNoteDetails summary').click();
  await page.locator('#taskNote').fill('<b>Första raden</b>\nAndra raden');
  await page.locator('#taskForm button[type=submit], #taskForm button[aria-label="Lägg till uppgift"]').click();
  const task = page.locator('.task').filter({has:page.getByRole('button', { name: 'Ändra Testuppgift', exact: true })});
  await expect(task).toBeVisible();
  await task.getByRole('button', { name: 'Visa anteckning' }).click();
  await expect(task.locator('.taskNoteText')).toHaveText('<b>Första raden</b>\nAndra raden', { useInnerText: true });
  await expect(task.locator('.taskNoteText b')).toHaveCount(0);
  await task.locator('.title').click();
  await page.locator('#editNote').fill('');
  await page.locator('#editForm').getByRole('button', { name: 'Spara' }).click();
  await expect(task.getByRole('button', { name: 'Visa anteckning' })).toHaveCount(0);
  await page.locator('#username').click();
  await page.getByRole('button', { name: 'Administration' }).click();
  await page.locator('#topicName').fill('Testämne');
  await page.locator('#topicForm').getByRole('button', { name: 'Spara' }).click();
  await page.locator('#topicList .task').filter({ hasText: 'Testämne' }).getByRole('button', { name: 'Ändra' }).click();
  await page.locator('#topicName').fill('Nytt namn');
  await page.locator('#topicForm').getByRole('button', { name: 'Spara' }).click();
  await expect(page.locator('#topicList')).toContainText('Nytt namn');
  await expect(page.locator('#topicList')).not.toContainText('Testämne');
  await page.locator('#seriesTitle').fill('Daglig testuppgift');
  await page.locator('#seriesNote').fill('Daglig anteckning');
  await page.locator('#seriesForm').getByRole('button', { name: 'Spara' }).click();
  await expect(page.locator('#seriesList')).toContainText('Daglig testuppgift');
  await page.locator('#adminClose').click();
  const series = page.locator('.task').filter({has:page.getByRole('button', { name: 'Ändra Daglig testuppgift', exact: true })});
  await series.getByRole('button', { name: 'Visa anteckning' }).click();
  await expect(series.locator('.taskNoteText')).toHaveText('Daglig anteckning');
  await series.getByRole('button', { name: 'Visa anteckning' }).click();
  await series.locator('.title').click();
  await page.locator('#seriesList .task').filter({ hasText: 'Daglig testuppgift' }).getByRole('button', { name: 'Ändra', exact: true }).click();
  await expect(page.locator('#seriesNote')).toHaveValue('Daglig anteckning');
  await page.locator('#adminClose').click();
  await page.locator('#newNoteDetails summary').click();
  await page.locator('#taskNote').fill('Osparad');
  await page.locator('#username').click();
  await page.locator('#logout').click();
  await expect(page.locator('#taskNote')).toHaveValue('');
  await expect(page.locator('#seriesNote')).toHaveValue('');
});

test('child can read notes without editing or completing the task', async ({ page }) => {
  await page.route('**/*', route => {
    const url = route.request().url();
    if (url === pageUrl) return route.fulfill({ contentType: 'text/html', body: pageHtml });
    if (url.includes('supabase-js')) return route.fulfill({
      contentType: 'application/javascript',
      body: `
        window.calls = [];
        const member = { data: { household_id: 'a', role: 'child' } };
        window.supabase = { createClient: () => ({
          auth: {
            getSession: async () => ({ data: { session: { user: { id: 'child-a' } } } }),
            onAuthStateChange: () => {},
            signOut: async () => ({})
          },
          from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => member }) }) }),
          rpc: async (name, args) => {
            window.calls.push({ name, args });
            return { data: { display_name: 'Barn', tasks: [{ id: 'test', title: 'Läsläxa', description: '<b>Läs sida 5</b>' }] } };
          }
        }) };
      `
    });
    return hubAsset(route);
  });
  await page.goto(pageUrl);
  const note = page.getByText('Anteckning för Läsläxa', { exact: true });
  await note.click();
  await expect(page.locator('.taskNoteText')).toHaveText('<b>Läs sida 5</b>');
  await expect(page.locator('.taskNoteText b')).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: 'Läsläxa' })).not.toBeChecked();
  await expect(page.locator('#app')).toBeHidden();
  expect(await page.evaluate(() => window.calls)).toEqual([
    { name: 'child_get_tasks', args: { p_token: null } }
  ]);
  await page.locator('#childLogout').click();
  await expect(page.locator('#childTasks')).toBeEmpty();
});

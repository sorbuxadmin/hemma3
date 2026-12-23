const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');

const pageUrl = 'http://localhost/index.html';
const pageHtml = readFileSync('index.html', 'utf8');

function hubAsset(route) {
  const match = new URL(route.request().url()).origin.concat(new URL(route.request().url()).pathname).match(/^http:\/\/localhost\/(hemma-(?:hub|update|family-inbox|document-reader|document-import)\.(css|js))$/);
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
  await page.setViewportSize({width:390,height:700});
  await page.locator('#taskTitle').fill('Testuppgift');
  await page.locator('#taskNoteButton').click();
  const note = page.locator('#taskNoteDraft');
  await note.fill('<b>Första raden</b>\nAndra raden');
  expect(await note.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
  await page.locator('#taskNoteDialog').getByRole('button',{name:'Klar'}).click();
  await page.locator('#ownerButton').click();
  await page.locator('#choiceItems').getByRole('checkbox',{name:'Jag'}).check();
  await page.locator('#choiceItems').getByRole('checkbox',{name:'Charlie'}).check();
  await page.locator('#choiceItems').getByRole('button',{name:'Klar'}).click();
  await page.locator('#taskForm button[type=submit], #taskForm button[aria-label="Lägg till uppgift"]').click();
  const task = page.locator('.task').filter({has:page.getByRole('button', { name: 'Ändra Testuppgift', exact: true })});
  await expect(task).toBeVisible();
  await expect(task.locator('.ownerInitial')).toHaveCount(2);
  await page.locator('#filterButton').click();
  await page.locator('#ownerCounts').getByRole('button',{name:/Charlie/}).click();
  await expect(task).toBeVisible();
  await page.locator('#ownerCounts').getByRole('button',{name:/Alex/}).click();
  await expect(task).toBeVisible();
  await page.locator('#resetFilters').click();

  await task.getByRole('button', { name: 'Visa anteckning' }).click();
  await expect(task.locator('.taskNoteText')).toHaveText('<b>Första raden</b>\nAndra raden', { useInnerText: true });
  await expect(task.locator('.taskNoteText b')).toHaveCount(0);
  await task.locator('.title').click();
  await page.locator('#editNoteButton').click();
  await expect(note).toHaveValue('<b>Första raden</b>\nAndra raden');
  await note.fill('Avbruten ändring');
  await page.locator('#taskNoteCancel').click();
  await page.locator('#editNoteButton').click();
  await expect(note).toHaveValue('<b>Första raden</b>\nAndra raden');
  await note.fill('');
  await page.locator('#taskNoteDialog').getByRole('button',{name:'Klar'}).click();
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
  await page.locator('#seriesNoteButton').click();
  await note.fill('Daglig anteckning');
  await page.locator('#taskNoteDialog').getByRole('button',{name:'Klar'}).click();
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
  await page.locator('#taskNoteButton').click();
  await note.fill('Osparad');
  await page.locator('#taskNoteDialog').getByRole('button',{name:'Klar'}).click();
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
  await expect(page.locator('#childTasks .taskNoteText')).toHaveText('<b>Läs sida 5</b>');
  await expect(page.locator('#childTasks .taskNoteText b')).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: 'Läsläxa' })).not.toBeChecked();
  await expect(page.locator('#app')).toBeHidden();
  expect(await page.evaluate(() => window.calls)).toEqual([
    { name: 'child_get_tasks', args: { p_token: null } }
  ]);
  await page.locator('#childLogout').click();
  await expect(page.locator('#childTasks')).toBeEmpty();
});

test('signed-in adult loads the household inbox and creates a shared task from its source', async ({ page }) => {
  await page.setViewportSize({width:390,height:740});
  await page.route('**/*', route => {
    const url = route.request().url();
    if (url === pageUrl) return route.fulfill({ contentType:'text/html', body:pageHtml });
    if (!url.includes('supabase-js')) return hubAsset(route);
    return route.fulfill({contentType:'application/javascript',body:`{
      const tasks=[], row={id:'entry',source:'Unikum',subject:'Testbarn',title:'Utflykt',summary:'Ta med matsäck.',
        date:'2026-12-17',task_title:'Packa matsäck',task_due:null,revision:1,is_new:true};
      window.inboxCalls=[];
      window.publishInboxRevision=()=>{ row.revision++; row.is_new=true; };
      window.supabase={createClient:()=>({
        auth:{getSession:async()=>({data:{session:{user:{id:'adult-a',email:'synthetic@example.test'}}}}),
          onAuthStateChange:()=>{},signOut:async()=>({})},
        from(table){
          const result={data:{profiles:[{id:'adult-a',display_name:'Vuxen',color:'#DCEAF8'}],
            tasks,categories:[],task_completions:[]}[table]};
          let updates;
          const q={select:()=>q,eq:()=>q,order:()=>q,range:()=>q,
            update:changes=>{updates=changes;return q},
            single:async()=>{Object.assign(tasks.find(task=>task.id==='task'),updates);return {data:{id:'task'}}},
            maybeSingle:async()=>({data:{household_id:'home-a',role:'adult'}}),
            then:resolve=>Promise.resolve(result).then(resolve)};
          return q;
        },
        async rpc(name,args){
          window.inboxCalls.push({name,args});
          if (name==='family_inbox_list') return {data:[{...row}]};
          if (name==='family_inbox_task_owners') return {data:args.p_task==='task'?['adult-a']:null};
          if (name==='family_inbox_import_options') return {data:[
            {source:'Unikum',subject:'Testbarn'},{source:'Unikum',subject:'Annat testbarn'},
            {source:'Pysslingen',subject:'Yngre testbarn'}
          ]};
          if (name==='family_inbox_import_save') return {data:{duplicate:true}};
          if (name==='family_inbox_import_task') {
            tasks.push({id:args.p_request,title:args.p_title,description:args.p_note,
              status:'todo',visibility:'shared',owner_id:null,priority:'normal'});
            return {data:args.p_request};
          }
          if (name==='family_inbox_mark_seen') {row.is_new=false;return {data:null}}
          if (name==='family_inbox_create_task') {
            row.task_id='task'; row.task_status='todo';
            tasks.push({id:'task',title:args.p_title,status:'todo',visibility:'shared',owner_id:null,priority:'normal'});
            return {data:'task'};
          }
          return {data:null};
        }
      })};
    }`});
  });
  await page.goto(pageUrl);
  const family=page.locator('#hubNav [data-hub-view="family"]');
  await expect(family).toHaveAccessibleName('Familj, 1 ny post');
  await expect(page.locator('#hubAgendaJump')).toBeHidden();
  expect(await page.evaluate(() => window.inboxCalls.some(call=>call.name==='family_inbox_mark_seen'))).toBe(false);
  await family.click();
  const header = page.locator('.hub-inbox-header');
  await expect(header.getByRole('heading',{name:'Info från skola/förskola',level:2})).toBeVisible();
  await expect(page.locator('#familyInbox .hub-inbox-header')).toHaveCount(0);
  expect(await header.evaluate(node => node.querySelector('button').getBoundingClientRect().left
    > node.querySelector('h2').getBoundingClientRect().left)).toBe(true);
  await expect(page.getByRole('button',{name:'Markera nya som lästa'})).toHaveCount(0);
  await page.getByRole('heading',{name:'Utflykt'}).scrollIntoViewIfNeeded();
  await expect(family).toHaveAccessibleName('Familj');
  await expect(page.locator('#hubFamilyBadge')).toBeHidden();
  await page.getByRole('button',{name:'Skapa uppgift',exact:true}).click();
  await page.getByRole('button',{name:'Skapa gemensam uppgift'}).click();
  await expect(page.getByRole('status').filter({hasText:'Gemensam uppgift skapad'})).toHaveCount(1);
  await page.getByRole('navigation',{name:'Huvudnavigation'}).getByRole('button',{name:'Uppgifter'}).click();
  await page.getByRole('button',{name:'Ändra Packa matsäck'}).click();
  await page.locator('#editOwnerButton').click();
  await page.locator('#choiceItems').getByRole('checkbox',{name:'Jag'}).check();
  await page.locator('#choiceItems').getByRole('button',{name:'Klar'}).click();
  await expect(page.locator('#editPrivate')).toBeDisabled();
  await page.locator('#editor').getByRole('button',{name:'Spara'}).click();
  await expect(page.locator('#editor')).toBeHidden();
  await page.getByRole('button',{name:'Ändra Packa matsäck'}).click();
  await expect(page.locator('#editOwnerButton')).toHaveText('Jag');
  await page.locator('#editor').getByRole('button',{name:'Avbryt'}).click();

  const calls = await page.evaluate(() => window.inboxCalls);
  expect(calls.find(call=>call.name==='family_inbox_mark_seen').args).toEqual({p_household:'home-a',p_items:[{id:'entry',revision:1}]});
  expect(calls.find(call=>call.name==='family_inbox_create_task').args).toEqual({
    p_household:'home-a',p_item:'entry',p_revision:1,p_title:'Packa matsäck',p_due:null,
  });
  await page.getByRole('navigation',{name:'Huvudnavigation'}).getByRole('button',{name:'Idag'}).click();
  await page.evaluate(() => {
    window.publishInboxRevision();
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const notice = page.locator('#familyInboxNotice');
  await expect(notice).toContainText('Ny info från skola/förskola');
  await expect(family).toHaveAccessibleName('Familj, 1 ny post');
  await notice.getByRole('button',{name:'Visa'}).click();
  await expect(page.getByRole('region',{name:'Info från skola/förskola'})).toBeVisible();
  await page.getByRole('button',{name:'Importera',exact:true}).click();
  const importer = page.getByRole('dialog',{name:'Importera underlag'});
  const source = importer.getByLabel('Källa');
  await source.selectOption('Pysslingen');
  await expect(importer.getByLabel('Barn').locator('option')).toHaveText(['Gemensamt / inget barn','Yngre testbarn']);
  await source.selectOption('Unikum');
  await expect(importer.getByLabel('Barn').locator('option')).toHaveText(['Gemensamt / inget barn','Testbarn','Annat testbarn']);
  await importer.getByLabel('Barn').selectOption('Testbarn');
  const intake = importer.getByLabel('Underlag – klistra in text eller bild');
  await page.evaluate(() => {
    window.readHemmaDocument = async file => {
      if (file.type !== 'image/png') throw new Error('Expected image');
      return 'Torsdag 17/12 är det skolavslutning.';
    };
  });
  await importer.getByLabel('Välj bild eller PDF').setInputFiles({
    name:'example.png',mimeType:'image/png',buffer:Buffer.from('synthetic file picker fixture')
  });
  await expect(importer.locator('.hub-import-proposals button')).toHaveCount(1);
  await expect(importer.getByLabel('Sammanfattning')).toHaveValue('Torsdag 17/12 är det skolavslutning.');

  await intake.fill('Veckobrev\n\nHej!\n\nOnsdag 16/12 är det utflykt till parken. Klassen samlas kl. 09.00.\n\nBekräfta barnpassning senast 17/12.\n\nHälsningar');
  await importer.getByRole('button',{name:'Hitta poster'}).click();
  const suggestions = importer.locator('.hub-import-proposals button');
  await expect(suggestions).toHaveCount(2);
  await expect(importer.getByLabel('Sammanfattning')).toHaveValue(/^Onsdag 16\/12.*utflykt/);
  await suggestions.nth(1).click();
  await expect(importer.getByLabel('Förslag på gemensam uppgift (frivilligt)')).toHaveValue('Bekräfta barnpassning senast 17/12.');
  await importer.getByRole('button',{name:'Spara i skolinformationen'}).click();
  await expect(importer.getByRole('alert')).toContainText('finns redan');
  expect(await page.evaluate(() => window.inboxCalls.find(call=>call.name==='family_inbox_import_save').args)).toMatchObject({
    p_source:'Unikum',p_subject:'Testbarn',p_title:'Bekräfta barnpassning senast 17/12',
    p_summary:'Bekräfta barnpassning senast 17/12.',
    p_task_title:'Bekräfta barnpassning senast 17/12.',p_fingerprint:expect.stringMatching(/^[a-f0-9]{64}$/)
  });
  await source.selectOption('other');
  await expect(importer.getByLabel('Barn')).toBeHidden();
  await expect(importer.getByLabel('Uppgift',{exact:true})).toHaveValue('Bekräfta barnpassning senast 17/12.');
  await intake.fill('En elev ska ha med en julklapp för 50 kr på fredag.');
  await importer.getByRole('button',{name:'Hitta poster'}).click();
  await expect(importer.getByLabel('Uppgift',{exact:true})).toHaveValue('Ta med en julklapp för 50 kr');
  await expect(importer.getByLabel('Klart senast (frivilligt)')).toHaveValue(/\d{4}-\d{2}-\d{2}/);
  const draftDate = await importer.getByLabel('Klart senast (frivilligt)').inputValue();
  expect(new Date(draftDate+'T12:00Z').getUTCDay()).toBe(5);
  await importer.getByLabel('Uppgift',{exact:true}).fill('Betala räkningen');
  await importer.getByLabel('Anteckning (frivillig)').fill('Kontrollera beloppet.');
  await importer.getByRole('button',{name:'Skapa gemensam uppgift'}).click();
  await expect(importer).toBeHidden();
  await expect(page.getByRole('checkbox',{name:'Betala räkningen'})).toBeVisible();
  expect(await page.evaluate(() => window.inboxCalls.find(call=>call.name==='family_inbox_import_task').args)).toMatchObject({
    p_household:'home-a',p_title:'Betala räkningen',p_note:'Kontrollera beloppet.',
    p_request:expect.stringMatching(/^[a-f0-9-]{36}$/)
  });
  await family.click();
  await page.getByRole('button',{name:'Importera',exact:true}).click();
  await importer.getByLabel('Källa').selectOption('other');
  await importer.getByLabel('Uppgift',{exact:true}).fill('Ordna julklapp');
  await importer.getByRole('button',{name:'Välj ansvarig eller privat'}).click();
  await expect(page.getByRole('textbox',{name:'Uppgiftens titel'})).toHaveValue('Ordna julklapp');
  await expect(page.getByRole('button',{name:'Ansvarig',exact:true})).toBeVisible();
  await expect(page.locator('#privateToggle')).toBeVisible();
});


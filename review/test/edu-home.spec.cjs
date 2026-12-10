const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');

async function app(page, role) {
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname === 'localhost') {
      const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
      const contentType = {html:'text/html',js:'application/javascript',css:'text/css'}[file.split('.').pop()];
      if (contentType) return route.fulfill({contentType, body:readFileSync(file, 'utf8')});
    }
    if (url.hostname !== 'cdn.jsdelivr.net') return route.abort();
    return route.fulfill({contentType:'application/javascript',body:`
      (() => {
      const role = ${JSON.stringify(role)};
      const user = {id:role,email:'synthetic@example.test'};
      window.supabase = {createClient:(_url,_key,options)=>{
        window.storageKey = options.auth.storageKey;
        return {
          auth:{
            getSession:async()=>({data:{session:role==='anonymous'?null:{user}}}),
            onAuthStateChange:fn=>{window.change=fn},
            signOut:async()=>{window.change('SIGNED_OUT',null);return {}}
          },
          from:name=>{
            const q = {select:()=>q,eq:()=>q,order:()=>q,range:()=>q,
              maybeSingle:async()=>({data:['adult','admin','child'].includes(role)?{household_id:'home',role}:null}),
              then:resolve=>resolve({data:[]})};
            return q;
          },
          rpc:async(name,args)=>{
            if(name==='child_get_tasks') return {data:{display_name:'Barn',tasks:[]}};
            if(name==='edu_home') return role==='unauthorized'?{error:{code:'42501'}}:
              {data:{hemma:role!=='edu-only',geometry:{count:role==='child'?2:3},algebra:{count:0},
                input:{count:1,latestQuiz:{correct:role==='child'?5:8,total:10}}}};
            if(name==='edu_progress') return {data:{admin:role==='global-admin', count:1, items:[
              {subject:'geometry',item:'omkrets',attempts:1,independent:1,supported:0,latest:'2026-01-01'}
            ]}};
            if(name==='edu_admin') return {data: args?.account ? {count:0,items:[]} : {
              users:[{user_id:'example',name:'Övningskonto',count:0}],next:null
            }};
            throw Error(name);
          }
        };
      }};
      })();
    `});
  });
}

for (const role of ['adult','admin','child']) test(role + ' opens personal EDU with the existing session and returns to their own Hemma view', async ({page})=>{
  await app(page, role);
  await page.goto('http://localhost/');
  await page.getByRole('button',{name:'Moduler',exact:true}).click();
  await page.getByRole('link',{name:'Öppna Min EDU'}).click();
  await expect(page.getByRole('heading',{name:'Min EDU'})).toBeVisible();
  await expect(page.getByRole('link',{name:/Studieavsnitt/})).toContainText(role==='child'?'5 av 10':'8 av 10');
  expect(await page.evaluate(()=>window.storageKey)).toBe('hemma3-auth');
  await page.reload();
  await expect(page.getByRole('link',{name:/Till Hemma/})).toBeVisible();
  await page.getByRole('link',{name:/Till Hemma/}).click();
  await expect(page.locator(role==='child'?'#childView':'#app')).toBeVisible();
});

test('EDU-only is redirected from Hemma and cannot see Hemma return or retained results after sign-out',async({page})=>{
  await app(page,'edu-only');
  await page.goto('http://localhost/');
  await expect(page).toHaveURL(/edu\.html$/);
  await expect(page.getByRole('link',{name:/Studieavsnitt/})).toBeVisible();
  await expect(page.getByRole('link',{name:/Till Hemma/})).toHaveCount(0);
  await page.getByRole('button',{name:'Logga ut'}).click();
  await expect(page.locator('#subjects')).toBeEmpty();
});

for (const role of ['anonymous','unauthorized']) test(role+' cannot open personal EDU activity',async({page})=>{
  await app(page,role);
  await page.goto('http://localhost/edu.html');
  await expect(page.getByRole('status')).toContainText(role==='anonymous'?'Logga in':'inte tillgång');
  await expect(page.locator('#subjects')).toBeHidden();
  await expect(page.locator('#return')).toBeHidden();
});

test('a household admin sees personal progression and no global admin controls', async ({page}) => {
  await app(page, 'admin');
  await page.goto('http://localhost/edu.html');
  await page.getByRole('button', {name:'Min progression'}).click();
  await expect(page.getByRole('heading', {name:'Min progression'})).toBeVisible();
  await expect(page.getByText(/omkrets.*1 självständiga/)).toBeVisible();
  await expect(page.getByRole('button', {name:'EDU Admin'})).toHaveCount(0);
  await expect(page.locator('#subjects')).toBeHidden();
});

test('a global EDU admin opens an inactive account and sign-out clears the view', async ({page}) => {
  await app(page, 'global-admin');
  await page.goto('http://localhost/edu.html');
  await page.getByRole('button', {name:'EDU Admin'}).click();
  await page.getByRole('button', {name:'Övningskonto'}).click();
  await expect(page.getByRole('heading', {name:'Övningskonto'})).toBeVisible();
  await expect(page.getByText('Ingen sparad aktivitet ännu.')).toBeVisible();
  await page.getByRole('button', {name:'Till användarlistan'}).click();
  await expect(page.getByRole('button', {name:'Övningskonto'})).toBeVisible();
  await page.getByRole('button', {name:'Logga ut'}).click();
  await expect(page.locator('#edu-detail-body')).toBeEmpty();
  await expect(page.locator('#edu-views')).toBeHidden();
});

const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
test('geometry loads server progression without live network',async({page})=>{
 await page.route('**/*',async route=>{
 const url=route.request().url();
 if(url==='http://edu.test/edu-outbox.js')return route.fulfill({contentType:'application/javascript',body:fs.readFileSync('edu-outbox.js','utf8')});
 if(url==='http://edu.test/geometri.html')return route.fulfill({contentType:'text/html',body:fs.readFileSync('geometri.html','utf8')});
 if(url.includes('supabase-js'))return route.fulfill({contentType:'application/javascript',body:`window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{user:{id:'synthetic-user'}}},error:null})},rpc:async(name,args)=>{window.testCalls.push(args);return {data:{_progress:{level:2,levelWins:1,wins:11}},error:null}}})};window.testCalls=[];`});
 return route.abort();
 });
 await page.goto('http://edu.test/geometri.html');
 await expect(page.locator('#memoryStatus')).toContainText('Kunskapsminne aktivt');
 await expect(page.locator('#progress')).toContainText('Nivå 3');
 expect(await page.evaluate(()=>window.testCalls.length)).toBe(1);
});

test('shared outbox persists offline events and isolates identities',async({page})=>{
 await page.route('**/*',r=>r.request().url()==='http://edu.test/'?r.fulfill({contentType:'text/html',body:'<html></html>'}):r.abort());
 await page.goto('http://edu.test/');
 await page.addScriptTag({content:fs.readFileSync('edu-outbox.js','utf8')});
 const result=await page.evaluate(async()=>{
 let id='a',offline=true,seen=[],status='';
 const options={subject:'test',identity:async()=>id,rpc:async e=>{if(offline)throw Error('offline');if(e)seen.push(e.p_id);return {}},onState:()=>{},onStatus:s=>status=s};
 let o=EDUOutbox(options);await o.init();o.enqueue({p_id:'event-1'});await new Promise(r=>setTimeout(r,20));
 id='b';offline=false;await o.sync();const isolated=seen.length===0;
 id='a';o=EDUOutbox(options);await o.init();return {isolated,seen,status,remaining:Object.keys(localStorage).filter(k=>k.startsWith('edu-outbox:test:')).length};
 });
 expect(result).toEqual({isolated:true,seen:['event-1'],status:'✓ Kunskapsminne aktivt',remaining:0});
});

test('demo uses mock data without live client',async({page})=>{
 const token=(Date.now()+3600000)+'.'+'a'.repeat(32);
 let external=0;
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='edu.test'&&['/geometri.html','/algebra.html','/edu-outbox.js'].includes(u.pathname))return r.fulfill({contentType:u.pathname.endsWith('.js')?'application/javascript':'text/html',body:fs.readFileSync(u.pathname.slice(1),'utf8')});external++;return r.abort()});
 await page.goto('http://edu.test/geometri.html?demo='+token);
 await expect(page.locator('#memoryStatus')).toContainText('Kunskapsminne aktivt');
 await expect(page.locator('#progress')).toContainText('Nivå 2');
 await page.goto('http://edu.test/algebra.html?demo='+token);
 await expect(page.locator('#memory')).toContainText('Kunskapsminne aktivt');
 expect(await page.evaluate(()=>typeof db==='object'&&db===null)).toBe(true);
});

test('geometry five independent answers advance exactly once each',async({page})=>{
 const token=(Date.now()+3600000)+'.'+'b'.repeat(32);
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='localhost'&&['/geometri.html','/edu-outbox.js','/edu-live-bank.js','/edu-lab/engine.js','/edu-lab/visuals.js','/edu-lab/topic-geometry.js'].includes(u.pathname))return r.fulfill({contentType:u.pathname.endsWith('.js')?'application/javascript':'text/html',body:fs.readFileSync(u.pathname.slice(1),'utf8')});return r.abort()});
 await page.goto('http://localhost/geometri.html?demo='+token);
 await expect(page.locator('#memoryStatus')).toContainText('Kunskapsminne aktivt');
 for(let i=0;i<5;i++){
 await page.evaluate(()=>{document.getElementById('answer').value=String(q.result).replace('.',',');syncSubmit();document.getElementById('answerform').requestSubmit();document.getElementById('answerform').requestSubmit()});
 await expect(page.locator('#progress')).toContainText('Pass: '+(i+1)+' lösta');
 await expect(page.locator('#nextButton')).toBeVisible();
 await page.locator('#nextButton').click();
 }
 await expect(page.locator('#progress')).toContainText('Nivå 3');
 await expect(page.locator('#progress')).toContainText('2 av 5 rätt');
 await page.reload();
 await expect(page.locator('#memoryStatus')).toContainText('Kunskapsminne aktivt');
 await expect(page.locator('#progress')).toContainText('2 av 5 rätt');
});

test('algebra independent answers persist and duplicate submit is ignored',async({page})=>{
 const token=(Date.now()+3600000)+'.'+'c'.repeat(32);
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='localhost'&&['/algebra.html','/edu-outbox.js'].includes(u.pathname))return r.fulfill({contentType:u.pathname.endsWith('.js')?'application/javascript':'text/html',body:fs.readFileSync(u.pathname.slice(1),'utf8')});return r.abort()});
 await page.goto('http://localhost/algebra.html?demo='+token);
 await expect(page.locator('#memory')).toContainText('Kunskapsminne aktivt');
 for(let i=0;i<5;i++){
 await page.evaluate(()=>{answer=String(q[2]);render();check();check()});
 await expect(page.locator('#score')).toContainText((i+1)+' lösta · '+(i+1)+' självständigt');
 await page.locator('#next').click();
 }
 await expect.poll(()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('edu-demo:'+new URLSearchParams(location.search).get('demo')+':algebra')).seen.length)).toBe(5);
 await page.reload();
 await expect(page.locator('#memory')).toContainText('Kunskapsminne aktivt');
 expect(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('edu-demo:'+new URLSearchParams(location.search).get('demo')+':algebra')).seen.length)).toBe(5);
});

test('geometry all stages with touch keypad and skip',async({browser})=>{
 const context=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const token=(Date.now()+3600000)+'.'+'d'.repeat(32);
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='localhost'&&['/geometri.html','/edu-outbox.js','/edu-live-bank.js','/edu-lab/engine.js','/edu-lab/visuals.js','/edu-lab/topic-geometry.js'].includes(u.pathname))return r.fulfill({contentType:u.pathname.endsWith('.js')?'application/javascript':'text/html',body:fs.readFileSync(u.pathname.slice(1),'utf8')});return r.abort()});
 await page.goto('http://localhost/geometri.html?demo='+token);
 await expect(page.locator('#memoryStatus')).toContainText('Kunskapsminne aktivt');
 for(let stage=0;stage<8;stage++){
  for(const [shape,mode] of await page.evaluate(s=>stages[s],stage)){
   await page.evaluate(([s,m])=>{document.getElementById('mixed').checked=false;document.getElementById('shape').value=s;modes();document.getElementById('mode').value=m;next()},[shape,mode]);
   const value=await page.evaluate(()=>String(Math.round(q.result*10)/10).replace('.',','));
   for(const digit of value)await page.locator('#keypad').getByRole('button',{name:digit,exact:true}).tap();
   await expect(page.locator('#check')).toBeEnabled();
   await page.locator('#skip').tap();
   await expect.poll(()=>page.locator('#answer').evaluate(el=>el.value)).toBe('');
  }
 }
 expect(errors).toEqual([]);await context.close();
});

test('geometry recovers stale keypad inert state on return without clearing answer',async({page})=>{
 const token=(Date.now()+3600000)+'.'+'e'.repeat(32);
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='localhost'&&['/geometri.html','/edu-outbox.js','/edu-live-bank.js','/edu-lab/engine.js','/edu-lab/visuals.js','/edu-lab/topic-geometry.js'].includes(u.pathname))return r.fulfill({contentType:u.pathname.endsWith('.js')?'application/javascript':'text/html',body:fs.readFileSync(u.pathname.slice(1),'utf8')});return r.abort()});
 await page.goto('http://localhost/geometri.html?demo='+token);
 await expect(page.locator('#memoryStatus')).toContainText('Kunskapsminne aktivt');
 await page.locator('#keypad').getByRole('button',{name:'1',exact:true}).click();
 await page.evaluate(()=>{document.getElementById('keypad').inert=true;window.dispatchEvent(new Event('pageshow'))});
 expect(await page.locator('#keypad').evaluate(el=>el.inert)).toBe(false);
 expect(await page.locator('#answer').evaluate(el=>el.value)).toBe('1');
 await page.locator('#keypad').getByRole('button',{name:'2',exact:true}).click();
 expect(await page.locator('#answer').evaluate(el=>el.value)).toBe('12');
});

for(const [subject,total] of [['geometri',22],['algebra',42]])test(subject+' shared formula coverage',async({page})=>{
 const token=(Date.now()+3600000)+'.'+'f'.repeat(32);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=new URL(r.request().url());const p=u.pathname.slice(1);if(u.hostname==='localhost'&&/^(?:geometri.html|algebra.html|edu-outbox.js|edu-live-bank.js|edu-live.css|edu-lab\/(?:engine|visuals|topic-geometry).js)$/.test(p))return r.fulfill({contentType:p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':'text/html',body:fs.readFileSync(p,'utf8')});return r.abort()});
 await page.setViewportSize({width:390,height:844});await page.goto('http://localhost/'+subject+'.html?demo='+token);
 await page.getByRole('button',{name:'Formler ⓘ'}).click();const area=page.getByLabel('Formelområde',{exact:true}),rule=page.getByLabel('Formel',{exact:true});let count=0;
 for(let i=0;i<await area.locator('option').count();i++){await page.locator('.edu-picker-list').nth(0).locator('button').nth(i).click();for(let j=0;j<await rule.locator('option').count();j++){await page.locator('.edu-picker-list').nth(1).locator('button').nth(j).click();const dots=page.locator('.edu-bank-lessons .dots button');expect(await dots.count()).toBeGreaterThanOrEqual(3);for(let k=0;k<await dots.count();k++){await dots.nth(k).click();await expect(dots.nth(k)).toHaveAttribute('aria-current','step');await expect(page.locator('.edu-bank-lessons .frame:not(.frame-inactive) .step-instruction')).not.toBeEmpty()}await expect(page.locator('.edu-bank-lessons .frame:not(.frame-inactive) .math')).not.toBeEmpty();if(subject==='geometri'){const svg=page.locator('.edu-bank-lessons .frame:not(.frame-inactive) svg');await expect(svg).toHaveCount(1);expect(await svg.evaluate(el=>el.childElementCount)).toBeGreaterThan(0)}count++}}
 expect(count).toBe(total);await page.setViewportSize({width:844,height:390});await page.getByRole('button',{name:'Stäng formelbanken'}).click();await expect(page.locator('#bankDialog')).not.toBeVisible();expect(errors).toEqual([]);
});

for(const subject of ['geometri','algebra'])test(subject+' orientation layout has no keypad overlap',async({page})=>{
 await page.route('**/*',r=>{const u=new URL(r.request().url()),p=u.pathname.slice(1);if(u.hostname==='localhost'&&/^(?:geometri.html|algebra.html|edu-outbox.js|edu-live-bank.js|edu-live.css|edu-lab\/(?:engine|visuals|topic-geometry).js)$/.test(p))return r.fulfill({contentType:p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':'text/html',body:fs.readFileSync(p,'utf8')});return r.abort()});
 await page.goto('http://localhost/'+subject+'.html?demo='+((Date.now()+3600000)+'.'+'a'.repeat(32)));
 for(const [width,height] of [[390,844],[844,390],[390,844]]){await page.setViewportSize({width,height});const q=page.locator(subject==='geometri'?'#question':'#prompt'),k=page.locator(subject==='geometri'?'#keypad':'#keys');await expect(q).toBeVisible();await expect(k).toBeVisible();const a=await q.boundingBox(),b=await k.boundingBox();expect(a.x+a.width<=b.x+1||b.x+b.width<=a.x+1||a.y+a.height<=b.y+1||b.y+b.height<=a.y+1).toBe(true);await k.getByRole('button',{name:'1',exact:true}).click();}
});

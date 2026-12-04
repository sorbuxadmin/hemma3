const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const origin='https://edu-preview.sorbux-admin.workers.dev';
for(const deployed of [false,true])test((deployed?'deployed':'built')+' demo isolation and formula coverage',async({page})=>{
 test.setTimeout(120000);
 const base=deployed?origin:'http://localhost';const errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==base){external.push(u.origin);return r.abort()}if(deployed)return r.continue();const p='edu-preview-dist'+(u.pathname==='/'?'/index.html':u.pathname);if(!fs.existsSync(p))return r.fulfill({status:404,body:''});return r.fulfill({contentType:p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':'text/html',body:fs.readFileSync(p)})});
 const response=await page.goto(base+'/');expect(response.status()).toBe(200);
 if(deployed){expect(response.headers()['content-security-policy']).toContain("connect-src 'self'");expect(response.headers()['x-robots-tag']).toContain('noindex')}
 await expect(page.locator('h1')).toContainText('separat DEMO'); await expect(page.locator('body')).toContainText('Preview pedagogisk variation');
 for(const [name,subject,total,memory] of [['Geometri','geometri',22,'#memoryStatus'],['Algebra','algebra',42,'#memory']]){
 await page.goto(base+'/');await page.getByRole('link',{name,exact:true}).click();
 expect(await page.locator('meta[name=edu-version]').getAttribute('content')).toBe(subject==='geometri'?'0.26':'0.20'); await expect(page.locator(memory)).toContainText('Kunskapsminne aktivt');
 expect(await page.evaluate(()=>EDUDemo.active&&EDUDemo.valid&&!window.supabase)).toBe(true);
 expect(await page.evaluate(()=>typeof eduDb!=='undefined'?eduDb===null:db===null)).toBe(true);
 if(!deployed&&subject==='geometri'){
 const cases=await page.evaluate(()=>[['rect','Area'],['rect','Omkrets'],['tri','Area'],['cube','Volym']].map(([shape,mode])=>{const d=data.find(d=>d[1]===shape),m=d[2].find(m=>m[0]===mode);return inverseGeometry({d,m,vals:[4,6,2],result:m[2](4,6,2)})}));
 const combined=await page.evaluate(()=>combinedGeometry({d:['','rect'],m:['Area'],vals:[4,6]}));expect(combined.given).toBe(20);expect(combined.result).toBe(24);expect(combined.steps.at(-1)).toContain('24 cm²');
 expect(cases.map(c=>c.given)).toEqual([24,20,12,64]);expect(cases.map(c=>c.result)).toEqual([6,6,6,4]);
 await page.evaluate(()=>{const original=Math.random;try{document.getElementById('mixed').checked=false;document.getElementById('shape').value=data.findIndex(d=>d[1]==='rect');modes();document.getElementById('mode').value=0;document.getElementById('support').value='apply';Math.random=()=>0.1;next()}finally{Math.random=original}});
 await expect(page.locator('#question')).toContainText('Beräkna höjden');
 await expect(page.locator('#dims')).toContainText('h = ?');
 await expect(page.locator('#measureOverlay')).toContainText('h = ?');
 await expect(page.locator('#unit')).toHaveText('cm');
 await page.evaluate(()=>solution());
 await expect(page.locator('#guideText')).toContainText('A = b × h');
 await page.evaluate(()=>guideMove(3));
 await expect(page.locator('#guideText')).toHaveText('h = 3 cm');
 }
 if(!deployed&&subject==='algebra'){
 const complex=await page.evaluate(()=>{const original=Math.random,previous=savedStats.paren;try{savedStats.paren={independent:4};Math.random=()=>0.1;return question('paren')}finally{Math.random=original;if(previous)savedStats.paren=previous;else delete savedStats.paren;next()}});expect(complex[3]).toHaveLength(3);expect(complex[3].at(-1).at(-1)).toBe('x = '+complex[2]);
 const variants=await page.evaluate(()=>{const original=Math.random;try{Math.random=()=>0.1;return ['one','two'].map(mode=>{const q=question(mode);return {equation:q[1],answer:q[2],last:q[3].at(-1).at(-1)}})}finally{Math.random=original;next()}});
 for(const v of variants){expect(v.equation).toContain(' − ');expect(v.last).toBe('x = '+v.answer)}
 }
 if(!deployed){
 const feedback=await page.evaluate(subject=>subject==='geometri'?[geometryFeedback({d:['','tri'],m:['Area'],result:12},24),geometryFeedback({d:['','cone'],m:['Volym'],result:10},30)]:[algebraFeedback('two',2,5),algebraFeedback('expr',2,5),algebraFeedback('one',-5,5)],subject);
 expect(feedback[0]).toContain(subject==='geometri'?'dela med två':'termen med x');
 expect(feedback[1]).toContain(subject==='geometri'?'en tredjedel':'koefficienterna');
 if(subject==='algebra')expect(feedback[2]).toContain('tecknet');
 }
 if(!deployed){
 await page.evaluate(subject=>{next();if(subject==='geometri'){document.getElementById('answer').value=String(q.result+100).replace('.',',');syncSubmit()}else{answer=String(q[2]+100);render()}},subject);
 await page.locator('#check').click();
 if(subject==='geometri'){await expect(page.locator('#retryOverlay')).toBeVisible();await page.locator('#retryConfirm').click();await expect(page.locator('#retryOverlay')).toBeHidden()}else await expect(page.locator('#feedback')).not.toBeEmpty();
 await page.evaluate(subject=>{if(subject==='geometri'){document.getElementById('answer').value=String(q.result).replace('.',',');syncSubmit()}else{answer=String(q[2]);render()}},subject);
 await page.locator('#check').click();
 await expect(page.locator(subject==='geometri'?'#progress':'#score')).toContainText('1 lösta · 0 självständigt');
 await page.locator(subject==='geometri'?'#nextButton':'#next').click();
 await page.evaluate(subject=>{if(subject==='geometri'){document.getElementById('answer').value=String(q.result).replace('.',',');syncSubmit()}else{answer=String(q[2]);render()}},subject);
 await page.locator('#check').click();
 await expect(page.locator(subject==='geometri'?'#progress':'#score')).toContainText('2 lösta · 1 självständigt');
 await page.locator(subject==='geometri'?'#nextButton':'#next').click();
 }
 if(!deployed){
 const before=await page.evaluate(subject=>EDUDemo.rpc(subject==='geometri'?'geometry':'algebra'),subject);
 await page.getByRole('button',{name:'Formler ⓘ'}).click();
 await page.getByRole('button',{name:'Stäng formelbanken'}).click();
 const expected=await page.evaluate(subject=>{const m=subject==='geometri'?moment():actualMode;if(subject==='geometri'){document.getElementById('answer').value=String(q.result).replace('.',',');syncSubmit()}else{answer=String(q[2]);render()}return m},subject);
 await page.locator('#check').click();
 await expect(page.locator(subject==='geometri'?'#progress':'#score')).toContainText('3 lösta · 1 självständigt');
 await expect.poll(()=>page.evaluate(({subject,expected})=>EDUDemo.rpc(subject==='geometri'?'geometry':'algebra').then(s=>s[expected]?.supported||0),{subject,expected})).toBe((before[expected]?.supported||0)+1);
 await page.reload();
 await expect(page.locator(memory)).toContainText('Kunskapsminne aktivt');
 expect(await page.evaluate(({subject,expected})=>EDUDemo.rpc(subject==='geometri'?'geometry':'algebra').then(s=>s[expected]?.supported||0),{subject,expected})).toBe((before[expected]?.supported||0)+1);
 }
 await page.setViewportSize({width:844,height:390});
 const q=page.locator(subject==='geometri'?'#question':'#prompt'), a=page.locator(subject==='geometri'?'#answerform':'.support-row');
 const qb=await q.boundingBox(),ab=await a.boundingBox();expect(qb).not.toBeNull();expect(ab).not.toBeNull();expect(qb.x+qb.width).toBeLessThanOrEqual(ab.x+1);
 await page.setViewportSize({width:390,height:844});
 await page.getByRole('button',{name:'Formler ⓘ'}).click();const area=page.getByLabel('Formelområde',{exact:true}),rule=page.getByLabel('Formel',{exact:true});let count=0;
 for(let i=0;i<await area.locator('option').count();i++){await page.locator('.edu-picker-list').nth(0).locator('button').nth(i).click();for(let j=0;j<await rule.locator('option').count();j++){await page.locator('.edu-picker-list').nth(1).locator('button').nth(j).click();const dots=page.locator('.edu-bank-lessons .dots button');await dots.last().click();await expect(dots.last()).toHaveAttribute('aria-current','step');count++}}
 expect(count).toBe(total);
 await page.getByRole('button',{name:'Stäng formelbanken'}).click();
 await page.locator('#eduHome').click();
 await expect(page.locator('h1')).toContainText('separat DEMO');
 await page.goto(base+'/'+subject+'.html');expect(await page.evaluate(()=>EDUDemo.active&&!EDUDemo.valid)).toBe(true);
 }
 expect(external).toEqual([]);expect(errors).toEqual([]);
});

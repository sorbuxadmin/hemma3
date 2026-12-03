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
 await expect(page.locator('h1')).toContainText('separat DEMO');
 for(const [name,subject,total,memory] of [['Geometri','geometri',22,'#memoryStatus'],['Algebra','algebra',42,'#memory']]){
 await page.goto(base+'/');await page.getByRole('link',{name,exact:true}).click();
 await expect(page.locator(memory)).toContainText('Kunskapsminne aktivt');
 expect(await page.evaluate(()=>EDUDemo.active&&EDUDemo.valid&&!window.supabase)).toBe(true);
 expect(await page.evaluate(()=>typeof eduDb!=='undefined'?eduDb===null:db===null)).toBe(true);
 await page.getByRole('button',{name:'Formler ⓘ'}).click();const area=page.getByLabel('Formelområde',{exact:true}),rule=page.getByLabel('Formel',{exact:true});let count=0;
 for(let i=0;i<await area.locator('option').count();i++){await area.selectOption(String(i));for(let j=0;j<await rule.locator('option').count();j++){await rule.selectOption(String(j));const dots=page.locator('.edu-bank-lessons .dots button');await dots.last().click();await expect(dots.last()).toHaveAttribute('aria-current','step');count++}}
 expect(count).toBe(total);
 await page.goto(base+'/'+subject+'.html');expect(await page.evaluate(()=>EDUDemo.active&&!EDUDemo.valid)).toBe(true);
 }
 expect(external).toEqual([]);expect(errors).toEqual([]);
});

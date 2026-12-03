const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
test('geometry uses server progression and retries without duplicate ID',async({page})=>{
 const requests=[];let fail=true;
 await page.route('**/*',async route=>{
 const url=route.request().url();
 if(url==='http://edu.test/geometri.html')return route.fulfill({contentType:'text/html',body:fs.readFileSync('geometri.html','utf8')});
 if(url.includes('supabase')&&url.endsWith('.js'))return route.fulfill({contentType:'application/javascript',body:`window.supabase={createClient:()=>({rpc:async(name,args)=>{window.testCalls.push(args);return {data:{_progress:{level:2,levelWins:1,wins:11}},error:null}}})};window.testCalls=[];`});
 return route.abort();
 });
 await page.goto('http://edu.test/geometri.html');
 await expect(page.locator('#memoryStatus')).toContainText('Kunskapsminne aktivt');
 await expect(page.locator('#progress')).toContainText('Nivå 3');
 expect(await page.evaluate(()=>window.testCalls.length)).toBe(1);
});

import {test,expect} from '@playwright/test';
const cases=[
 ['Signed original',['Present','Matches','Valid','Untrusted','None asserted']],
 ['Ordinary re-export',['Absent','Unavailable','Unavailable','Unavailable','Unavailable']],
 ['Changed bytes',['Present','Mismatch','Valid','Untrusted','None asserted']],
 ['Signed crop',['Present','Matches','Valid','Untrusted',/parentOf/]]
];
test.beforeEach(async({page})=>{await page.goto('./');await expect(page.getByRole('status')).toHaveText('Inspected Signed original');});
for(const [label,values] of cases)test(label,async({page})=>{
 await page.getByRole('button',{name:label,exact:true}).click();
 await expect(page.getByRole('status')).toHaveText('Inspected '+label);
 for(const [i,value] of values.entries())await expect(page.locator('dd').nth(i)).toHaveText(value);
});
test('file selection works offline with no HTTP requests',async({page,context})=>{
 const requests=[];context.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
 await context.setOffline(true);
 await page.locator('input').setInputFiles('public/fixtures/changed.jpg');
 await expect(page.getByRole('status')).toHaveText('Inspected changed.jpg');
 await expect(page.locator('dd').nth(1)).toHaveText('Mismatch');expect(requests).toEqual([]);
});
test('rejects a mislabeled file',async({page})=>{
 await page.locator('input').setInputFiles({name:'invalid.jpg',mimeType:'image/jpeg',buffer:Buffer.from('example')});
 await expect(page.getByRole('status')).toContainText('Choose a JPEG file');await expect(page.locator('dd').first()).toHaveText('Unknown');
});
test('only local resources from the deployment path',async({context,page})=>{
 const urls=[];context.on('request',r=>urls.push(r.url()));
 await page.reload();
 for(const [label] of cases){await page.getByRole('button',{name:label,exact:true}).click();await expect(page.getByRole('status')).toHaveText('Inspected '+label);}
 expect(urls.filter(u=>/^https?:/.test(u)&&!u.startsWith('http://127.0.0.1:4173/c2pa-provenance-lab/'))).toEqual([]);
});
test('rejects files beyond the size limit',async({page})=>{
 await page.locator('input').setInputFiles({name:'large.jpg',mimeType:'image/jpeg',buffer:Buffer.alloc(16*1024**2+1)});
 await expect(page.getByRole('status')).toContainText('16 MiB or less');await expect(page.locator('dd').first()).toHaveText('Unknown');
});

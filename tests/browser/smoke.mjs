import {chromium} from 'playwright';import assert from 'node:assert/strict';import fs from 'node:fs';
const demo=JSON.parse(fs.readFileSync(new URL('../../.local/phase7-demo.json',import.meta.url),'utf8'));
const browser=await chromium.launch({headless:true,...(process.env.RS7_BROWSER==="chrome"?{channel:"chrome"}:{})});
try{for(const role of ['FLEET_ADMIN','CUSTOMER']){const a=demo.accounts.find(x=>x.organization==='routesphere-demo'&&x.role===role);assert(a);const page=await browser.newPage();try{
 await page.goto((process.env.RS7_WEB_URL??'http://127.0.0.1:3097')+'/login');
 await page.getByLabel('Organization slug').fill(a.organization);await page.getByLabel('Email',{exact:true}).fill(a.email);await page.getByLabel('Password',{exact:true}).fill(demo.password);await page.getByRole('button',{name:'Sign in',exact:true}).click();
 await page.getByRole('button',{name:'Sign out',exact:true}).waitFor({timeout:30000});
 const nav=page.getByRole('navigation',{name:'Workspace'});await nav.getByRole('button',{name:'Shipments',exact:true}).waitFor();assert.equal(await nav.getByRole('button',{name:'Fleet',exact:true}).count(),role==='FLEET_ADMIN'?1:0);
 await page.getByRole('button',{name:'Sign out',exact:true}).click();await page.getByRole('button',{name:'Sign in',exact:true}).waitFor({timeout:30000});console.log('PASS browser '+role);
 }finally{await page.close();}}}finally{await browser.close();}


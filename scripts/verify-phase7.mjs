import assert from 'node:assert/strict';import fs from 'node:fs';import {randomUUID} from 'node:crypto';import {setTimeout as sleep} from 'node:timers/promises';
const demo=JSON.parse(fs.readFileSync(new URL('../.local/phase7-demo.json',import.meta.url),'utf8'));
const api=process.env.RS7_API_URL??'http://127.0.0.1:5097',web=process.env.RS7_WEB_URL??'http://127.0.0.1:3097';
async function call(path,status,token,body,method=body===undefined?'GET':'POST',base=api){const r=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(15000)});assert.equal(r.status,status,`${path}: expected ${status}, received ${r.status}`);return status===204?null:r.json();}
const sessions=[];
try{
 const ready=await call('/ready',200);assert.equal(ready.status,'ready');assert.equal((await fetch(web+'/login')).status,200);
 const login=async(role)=>{const a=demo.accounts.find(a=>a.organization==='routesphere-demo'&&a.role===role);assert(a);const s=await call('/api/v1/auth/login',200,null,{organization:a.organization,email:a.email,password:demo.password});sessions.push(s.accessToken);return s.accessToken;};
 const admin=await login('FLEET_ADMIN'),customer=await login('CUSTOMER');
 const own=demo.sample['routesphere-demo'].shipment,other=demo.sample['routesphere-other'].shipment;
 await call('/api/v1/ops/shipments/'+other,404,admin);
 const answer=await call('/api/logistics/ai/ask',200,admin,{question:'shipment status',shipmentId:own},'POST',web);assert.equal(answer.evidence[0].id,own);assert.equal(answer.provider,'extractive');
 await call('/api/logistics/ai/ask',404,customer,{question:'shipment status',shipmentId:other},'POST',web);
 console.log('PASS readiness, browser proxy, deterministic AI and tenant isolation');
 const path='/api/v1/integrations/preview',body={operation:'geocode',value:'Indore'};
 await call(path,401,null,body);await call(path,403,customer,body);
 assert.equal((await call(path,200,admin,body)).sandbox,true);
 const label={operation:'label',value:'RS-TEST'};assert.deepEqual(await call(path,200,admin,label),await call(path,200,admin,label));
 await call(path,200,admin,{operation:'notification',value:'RS-TEST'});await call(path,429,admin,{...body,simulate:'throttle'});await call(path,503,admin,{...body,simulate:'outage'});await call(path,400,admin,{...body,extra:true});
 console.log('PASS sandbox role checks, deterministic previews and simulated provider failures');
 const suffix=randomUUID().slice(0,12),v=await call('/api/v1/ops/vehicles',201,admin,{registration:'P7-'+suffix,capacityKg:100});
 const gps='/api/v1/tracking/vehicles/'+v.id;
 const first={eventKey:suffix+'-first',observedAt:new Date(Date.now()-60000).toISOString(),latitude:22.7,longitude:75.8};
 const latest={...first,eventKey:suffix+'-latest',observedAt:new Date().toISOString(),latitude:22.75};
 const late={...first,eventKey:suffix+'-late',observedAt:new Date(Date.now()-30000).toISOString(),latitude:22.73};
 await call(gps+'/events',400,admin,{...first,latitude:91});await call(gps+'/events',201,admin,first);await call(gps+'/events',201,admin,latest);await call(gps+'/events',201,admin,late);assert.equal((await call(gps+'/events',200,admin,latest)).duplicate,true);await call(gps+'/events',409,admin,{...latest,latitude:23});assert.equal((await call(gps+'/latest',200,admin)).position.event_key,latest.eventKey);
 console.log('PASS GPS validation, duplicate and out-of-order events');
 const source=await call('/api/v1/ops/shipments/'+own,200,admin);
 const shipment=await call('/api/v1/ops/shipments',201,admin,{trackingNumber:'P7-DELAY-'+suffix,customerId:source.customer_id,warehouseId:source.warehouse_id,weightKg:1,origin:'Synthetic origin',destination:'Synthetic destination'});
 const deadline='/api/v1/tracking/shipments/'+shipment.id+'/deadline',due={dueAt:new Date(Date.now()-1000).toISOString()};
 const job=await call(deadline,200,admin,due,'PUT');assert.equal((await call(deadline,200,admin,due,'PUT')).id,job.id);
 let alert;for(let i=0;i<30;i++){alert=(await call('/api/v1/tracking/alerts',200,admin)).items.find(x=>x.job_id===job.id);if(alert)break;await sleep(1000);}assert(alert,'Dispatch worker did not produce delay alert');
 assert.equal((await call('/api/v1/tracking/alerts',200,admin)).items.filter(x=>x.job_id===job.id).length,1);
 await call('/api/v1/ops/shipments/'+shipment.id+'/status',200,admin,{status:'CANCELLED'});assert(!(await call('/api/v1/tracking/alerts',200,admin)).items.some(x=>x.job_id===job.id));
 console.log('PASS dispatch worker, delay job idempotency and terminal-state filtering');
}finally{for(const t of sessions){try{await call('/api/v1/auth/logout',204,t,{});}catch{}}}

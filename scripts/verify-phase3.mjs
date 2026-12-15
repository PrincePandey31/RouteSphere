import assert from 'node:assert/strict';
import fs from 'node:fs';
import {randomUUID} from 'node:crypto';
const data=JSON.parse(fs.readFileSync(new URL('../.local/phase2-demo.json',import.meta.url),'utf8'));
const base='http://127.0.0.1:5075/api/v1/';
const org='routesphere-demo', sample=data.sample[org], other=data.sample['routesphere-other'];
const suffix=randomUUID().slice(0,12);const sessions={};
async function call(path,{method='GET',token,body}={}){const r=await fetch(base+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),'Content-Type':'application/json'},...(body!==undefined?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(12000)});return {status:r.status,body:r.status===204?null:await r.json()};}
async function req(path,status,token,body,method=body===undefined?'GET':'POST'){const r=await call(path,{token,body,method});assert.equal(r.status,status,`${method} ${path}: expected ${status}, received ${r.status} (${r.body?.error?.code||''})`);return r.body;}
try {
 for(const role of ['FLEET_ADMIN','DISPATCHER','DRIVER','WAREHOUSE_OPERATOR','CUSTOMER']){const a=data.accounts.find(a=>a.organization===org&&a.role===role);sessions[role]=await req('auth/login',200,undefined,{organization:org,email:a.email,password:data.password});}
 const a=sessions.FLEET_ADMIN.accessToken,d=sessions.DISPATCHER.accessToken,driver=sessions.DRIVER.accessToken,w=sessions.WAREHOUSE_OPERATOR.accessToken,c=sessions.CUSTOMER.accessToken;
 const original=await req('ops/shipments/'+sample.shipment,200,a);
 const create={trackingNumber:'TEST-'+suffix,customerId:sessions.CUSTOMER.user.id,warehouseId:original.warehouse_id,weightKg:1,origin:'Synthetic Indore depot',destination:'Synthetic delivery point'};
 await req('ops/catalog/vehicles',401);await req('ops/catalog/vehicles',403,c);await req('ops/shipments/'+other.shipment,404,a);await req('ops/shipments',403,c,create);await req('ops/shipments',400,d,{...create,weightKg:-1});
 const s=await req('ops/shipments',201,d,create);const path='ops/shipments/'+s.id;console.log('PASS creation, validation, role and tenant isolation:',s.tracking_number);
 await req('ops/shipments',409,d,create);await req(path,200,c);await req(path,404,driver);
 await req(path,200,d,{origin:create.origin,destination:create.destination,weightKg:100000},'PATCH');
 const assignment={driverId:sessions.DRIVER.user.id,vehicleId:sample.vehicle};
 await req(path+'/assign',409,d,assignment);await req(path,200,d,{origin:create.origin,destination:create.destination,weightKg:1},'PATCH');
 const results=await Promise.all([call(path+'/assign',{method:'POST',token:d,body:assignment}),call(path+'/assign',{method:'POST',token:d,body:assignment})]);assert.deepEqual(results.map(x=>x.status).sort(),[201,409]);console.log('PASS capacity and concurrent assignment');
 await req(path,200,driver);await req(path+'/status',409,driver,{status:'IN_TRANSIT'});await req(path+'/warehouse',409,w,{event:'LOADED'});await req(path+'/warehouse',200,w,{event:'RECEIVED'});await req(path+'/warehouse',200,w,{event:'LOADED'});await req(path+'/status',200,driver,{status:'IN_TRANSIT'});
 const proof={recipient:'Synthetic recipient',note:'Demo only',fileName:'delivery.txt',contentBase64:Buffer.from('Synthetic delivery receipt '+suffix).toString('base64')};
 await req(path+'/proof',403,c,proof);await req(path+'/proof',400,driver,{...proof,contentBase64:'!!!!'});await req(path+'/proof',201,driver,proof);await req(path+'/proof',409,a,proof);assert.equal((await req(path,200,c)).status,'DELIVERED');assert.equal((await req(path+'/proof',200,c)).contentBase64,proof.contentBase64);await req(path,404,driver);console.log('PASS warehouse lifecycle and delivery proof');
 const v=await req('ops/vehicles',201,a,{registration:'TEST-'+suffix,capacityKg:20});const m=await req('ops/vehicles/'+v.id+'/maintenance',201,a,{description:'Synthetic inspection'});await req('ops/vehicles/'+v.id+'/maintenance',409,a,{description:'Duplicate'});await req('ops/vehicles/'+v.id,409,a,{registration:'TEST-'+suffix,capacityKg:30},'PATCH');await req('ops/maintenance/'+m.id+'/close',200,a,{resolution:'Inspection complete'});await req('ops/vehicles/'+v.id,200,a,{registration:'TEST-'+suffix,capacityKg:30},'PATCH');console.log('PASS maintenance and vehicle state');
 const cancelled=await req('ops/shipments',201,d,{...create,trackingNumber:'CANCEL-'+suffix});await req('ops/shipments/'+cancelled.id+'/status',200,d,{status:'CANCELLED'});await req('ops/shipments/'+cancelled.id+'/assign',409,d,assignment);console.log('PASS cancellation');
 console.log('Phase 3 live verification passed. Synthetic test records retained as evidence.');
} finally {for(const s of Object.values(sessions)){try{await req('auth/logout',204,s.accessToken,{});}catch{/* preserve original error */}}}

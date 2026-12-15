import fs from 'node:fs';import {randomBytes} from 'node:crypto';
const file=new URL('../.env.phase7',import.meta.url);
if(!fs.existsSync(file))fs.writeFileSync(file,['RS7_DB_PASSWORD','RS7_JWT_SECRET','RS7_AI_TOKEN'].map(k=>k+'='+randomBytes(48).toString('hex')).concat(['RS7_WEB_PORT=3097','RS7_API_PORT=5097','']).join('\n'),{flag:'wx',mode:0o600});
console.log('Phase 7 isolated configuration ready. Existing values preserved.');

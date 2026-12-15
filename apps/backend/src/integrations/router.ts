import {Router} from 'express';
import {z} from 'zod';
const input=z.object({operation:z.enum(['geocode','label','notification']),value:z.string().min(1).max(80).regex(/^[A-Za-z0-9 _-]+$/),simulate:z.enum(['ok','throttle','outage']).default('ok')}).strict();
const output=z.union([z.object({sandbox:z.literal(true),operation:z.literal('geocode'),latitude:z.number().min(-90).max(90),longitude:z.number().min(-180).max(180)}).strict(),z.object({sandbox:z.literal(true),operation:z.enum(['label','notification']),reference:z.string().regex(/^[a-f0-9]{20}$/),status:z.literal('PREVIEW_ONLY')}).strict()]);
export function integrationRouter(){
 const r=Router();
 r.post('/preview',async(req,res)=>{
  if(!['FLEET_ADMIN','DISPATCHER'].includes(res.locals.principal?.role)){res.status(403).json({error:{code:'FORBIDDEN'}});return;}
  const parsed=input.safeParse(req.body);if(!parsed.success){res.status(400).json({error:{code:'INVALID_INPUT'}});return;}
  try{
   const url=new URL('/preview',process.env.SANDBOX_URL??'http://127.0.0.1:8174');
   const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(parsed.data),signal:AbortSignal.timeout(2500),redirect:'error'});
   if(!response.ok){const status=[404,429,503].includes(response.status)?response.status:502;if(status===429)res.setHeader('Retry-After','2');res.status(status).json({error:{code:'SANDBOX_FAILURE'}});return;}
   const result=output.parse(await response.json());if(result.operation!==parsed.data.operation)throw Error('Mismatched response');res.json(result);
  }catch{res.status(503).json({error:{code:'SANDBOX_UNAVAILABLE'}});}
 });return r;
}

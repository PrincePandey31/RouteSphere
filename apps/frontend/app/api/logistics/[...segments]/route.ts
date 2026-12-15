import {allowedPath} from '../../../workspace/contracts';
export const dynamic='force-dynamic';
async function forward(req:Request,ctx:{params:Promise<{segments:string[]}>}){
 const url=new URL(req.url);const path=allowedPath(req.method,(await ctx.params).segments,url.searchParams);
 if(!path)return Response.json({error:{code:'NOT_FOUND'}},{status:404});
 const token=req.headers.get('authorization');if(!token||!/^Bearer \S+$/.test(token))return Response.json({error:{code:'UNAUTHORIZED'}},{status:401});
 if(req.method!=='GET'&&req.headers.get('origin')&&![url.origin,...(process.env.ROUTESPHERE_WEB_ORIGINS??'').split(',').map(s=>s.trim()).filter(Boolean)].includes(req.headers.get('origin')??''))return Response.json({error:{code:'ORIGIN_DENIED'}},{status:403});
 try{const body=req.method==='GET'?undefined:await req.text();if(body&&new TextEncoder().encode(body).length>32768)return Response.json({error:{code:'INVALID_INPUT'}},{status:413});const r=await fetch(new URL('/api/v1/'+path,process.env.ROUTESPHERE_API_URL||'http://127.0.0.1:5075'),{method:req.method,headers:{Authorization:token,'Content-Type':'application/json'},body,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});return new Response(r.status===204?null:await r.text(),{status:r.status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});}catch{return Response.json({error:{code:'API_UNAVAILABLE'}},{status:502});}
}
export const GET=forward;export const POST=forward;export const PATCH=forward;export const PUT=forward;

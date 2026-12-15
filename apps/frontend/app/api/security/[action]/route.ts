export const dynamic='force-dynamic';
const paths:Record<string,string>={login:'auth/login',refresh:'auth/refresh',logout:'auth/logout',me:'auth/me',shipments:'shipments'};
async function forward(req:Request,context:{params:Promise<{action:string}>}){
 const {action}=await context.params;const path=paths[action];const method=['login','refresh','logout'].includes(action)?'POST':'GET';
 if(!Object.hasOwn(paths,action)||!path||req.method!==method)return Response.json({error:{code:'NOT_FOUND'}},{status:404});
 if(method==='POST'&&req.headers.get('origin')&&![new URL(req.url).origin,...(process.env.ROUTESPHERE_WEB_ORIGINS??'').split(',').map(s=>s.trim()).filter(Boolean)].includes(req.headers.get('origin')??''))return Response.json({error:{code:'ORIGIN_DENIED'}},{status:403});
 const headers=new Headers({'Content-Type':'application/json'});const authorization=req.headers.get('authorization');if(authorization)headers.set('Authorization',authorization);
 try{const body=method==='POST'?await req.text():undefined;if(body&&body.length>32768)return Response.json({error:{code:'INVALID_INPUT'}},{status:413});const base=process.env.ROUTESPHERE_API_URL||'http://127.0.0.1:5075';const r=await fetch(new URL('/api/v1/'+path,base),{method,headers,body,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});return new Response(r.status===204?null:await r.text(),{status:r.status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});}catch{return Response.json({error:{code:'API_UNAVAILABLE'}},{status:502});}
}
export const GET=forward;export const POST=forward;

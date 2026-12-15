import { Router, type Request, type Response, type NextFunction } from 'express';
import type { Pool, PoolClient } from 'pg';
import type { Redis } from 'ioredis';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { checkPassword, hashToken, newRefresh, issueAccess, verifyAccess, type Claims } from './crypto.js';
import { shipmentScope, mayReadGps, type Role } from './scope.js';
import { operationsRouter } from '../operations/router.js';
import { trackingRouter } from '../tracking/router.js';
import { aiRouter } from '../ai/router.js';
import { integrationRouter } from '../integrations/router.js';
type Principal = { id:string; organization_id:string; email:string; display_name:string; role:Role; sid:string };
const loginSchema = z.object({organization:z.string().regex(/^[a-z0-9-]{2,50}$/),email:z.string().email().max(254),password:z.string().min(1).max(128)}).strict();
const refreshSchema = z.object({refreshToken:z.string().regex(/^[A-Za-z0-9_-]{43}$/)}).strict();
const dummyHash = `${'0'.repeat(32)}:${'0'.repeat(128)}`;
function fail(res:Response,status:number,code:string) { res.status(status).json({error:{code,requestId:res.getHeader('X-Request-Id')}}); }
function publicUser(p:Principal) { return {id:p.id,organizationId:p.organization_id,email:p.email,name:p.display_name,role:p.role}; }
async function audit(db:Pool|PoolClient,p:Principal,action:string,res:Response) { await db.query('INSERT INTO audit_events(organization_id,actor_id,action,request_id) VALUES($1,$2,$3,$4)',[p.organization_id,p.id,action,String(res.getHeader('X-Request-Id')||'unknown')]); }
export function securityRouter(pool:Pool,redis:Redis,key:string) {
  if(key.length<64) throw new Error('AUTH_JWT_SECRET must contain at least 64 characters');
  const router = Router();
  async function limit(req:Request,res:Response,next:NextFunction) {
    // Atomic fixed-window counter; fail closed if Redis is unavailable.
    const k = `rs:auth:${hashToken(req.ip||'local')}`;
    try { const count = Number(await redis.eval("local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],60) end; return n",1,k)); if(count>30){res.setHeader('Retry-After','60');return fail(res,429,'RATE_LIMIT');} next(); } catch {fail(res,503,'AUTH_TEMPORARILY_UNAVAILABLE');}
  }
  function tokens(p:Principal,refreshToken:string) { return {user:publicUser(p),accessToken:issueAccess(key,{sub:p.id,org:p.organization_id,sid:p.sid}),refreshToken,expiresIn:900}; }
  async function current(c:Claims):Promise<Principal|undefined> {
    const result = await pool.query<Principal>(`SELECT u.id,u.organization_id,u.email,u.display_name,u.role,s.id AS sid FROM sessions s JOIN users u ON u.id=s.user_id AND u.organization_id=s.organization_id WHERE s.id=$1 AND u.id=$2 AND u.organization_id=$3 AND u.active AND s.revoked_at IS NULL AND s.expires_at>now()`,[c.sid,c.sub,c.org]); return result.rows[0];
  }
  async function auth(req:Request,res:Response,next:NextFunction) {
    const c=verifyAccess(key,req.get('Authorization')?.match(/^Bearer (\S+)$/)?.[1]||'');
    if(!c)return fail(res,401,'UNAUTHORIZED');
    const p=await current(c); if(!p)return fail(res,401,'UNAUTHORIZED'); res.locals.principal=p; next();
  }
  router.post('/auth/login',limit,async(req,res)=>{
    const body=loginSchema.safeParse(req.body); if(!body.success)return fail(res,400,'INVALID_INPUT');
    const {organization,email,password}=body.data;
    const q=await pool.query<Principal & {password_hash:string}>(`SELECT u.id,u.organization_id,u.email,u.display_name,u.role,u.password_hash FROM users u JOIN organizations o ON o.id=u.organization_id WHERE o.slug=$1 AND u.email=$2 AND u.active`,[organization,email.toLowerCase()]);
    const user=q.rows[0]; const ok=await checkPassword(password,user?.password_hash||dummyHash);
    if(!ok||!user)return fail(res,401,'INVALID_CREDENTIALS');
    const p={...user,sid:randomUUID()}; const refresh=newRefresh(); const db=await pool.connect();
    try {await db.query('BEGIN');await db.query(`INSERT INTO sessions(id,organization_id,user_id,refresh_hash,expires_at) VALUES($1,$2,$3,$4,now()+interval '7 days')`,[p.sid,p.organization_id,p.id,hashToken(refresh)]);await audit(db,p,'LOGIN',res);await db.query('COMMIT');res.json(tokens(p,refresh));}catch(e){await db.query('ROLLBACK');throw e;}finally{db.release();}
  });
  router.post('/auth/refresh',limit,async(req,res)=>{
    const b=refreshSchema.safeParse(req.body);if(!b.success)return fail(res,400,'INVALID_INPUT');
    const hash=hashToken(b.data.refreshToken); const db=await pool.connect();
    try {await db.query('BEGIN');
      // Resolve both current and previously rotated tokens, then lock the session row.
      const lookup=await db.query<{id:string}>('SELECT id FROM sessions WHERE refresh_hash=$1 UNION SELECT session_id AS id FROM refresh_history WHERE token_hash=$1',[hash]);
      if(!lookup.rows[0]){await db.query('ROLLBACK');return fail(res,401,'UNAUTHORIZED');}
      const q=await db.query<Principal & {refresh_hash:string; valid:boolean}>(`SELECT u.id,u.organization_id,u.email,u.display_name,u.role,s.id AS sid,s.refresh_hash,(s.revoked_at IS NULL AND s.expires_at>now() AND u.active) AS valid FROM sessions s JOIN users u ON u.id=s.user_id AND u.organization_id=s.organization_id WHERE s.id=$1 FOR UPDATE OF s`,[lookup.rows[0].id]);
      const p=q.rows[0];if(!p||!p.valid){await db.query('ROLLBACK');return fail(res,401,'UNAUTHORIZED');}
      if(p.refresh_hash!==hash){await db.query('UPDATE sessions SET revoked_at=now() WHERE id=$1',[p.sid]);await audit(db,p,'REFRESH_REPLAY_REVOKED',res);await db.query('COMMIT');return fail(res,401,'UNAUTHORIZED');}
      const refresh=newRefresh(); await db.query('INSERT INTO refresh_history(token_hash,session_id) VALUES($1,$2)',[hash,p.sid]);await db.query('UPDATE sessions SET refresh_hash=$1 WHERE id=$2',[hashToken(refresh),p.sid]);await audit(db,p,'REFRESH',res);await db.query('COMMIT');res.json(tokens(p,refresh));
    } catch(e){await db.query('ROLLBACK');throw e;}finally{db.release();}
  });
  router.post('/auth/logout',auth,async(_req,res)=>{const p=res.locals.principal as Principal;const db=await pool.connect();try{await db.query('BEGIN');await db.query('UPDATE sessions SET revoked_at=now() WHERE id=$1',[p.sid]);await audit(db,p,'LOGOUT',res);await db.query('COMMIT');res.status(204).end();}catch(e){await db.query('ROLLBACK');throw e;}finally{db.release();}});
  router.get('/auth/me',auth,(_req,res)=>{res.json({user:publicUser(res.locals.principal as Principal)});});
  router.get('/shipments',auth,async(req,res)=>{
    const p=res.locals.principal as Principal;const parsed=z.object({limit:z.coerce.number().int().min(1).max(100).default(25),offset:z.coerce.number().int().min(0).max(10000).default(0)}).strict().safeParse(req.query);if(!parsed.success)return fail(res,400,'INVALID_INPUT');
    const q=await pool.query(`SELECT s.id,s.tracking_number,s.status,s.weight_kg,s.created_at FROM shipments s WHERE s.organization_id=$1 AND ($2::uuid IS NOT NULL) AND (${shipmentScope(p.role)}) ORDER BY s.created_at DESC,s.id LIMIT $3 OFFSET $4`,[p.organization_id,p.id,parsed.data.limit,parsed.data.offset]);res.json({items:q.rows,...parsed.data});
  });
  router.get('/vehicles/:id/location-history',auth,async(req,res)=>{
    const p=res.locals.principal as Principal;if(!mayReadGps(p.role))return fail(res,403,'FORBIDDEN');const id=z.string().uuid().safeParse(req.params.id);if(!id.success)return fail(res,400,'INVALID_INPUT');
    // The permission check and location read share one SQL statement/snapshot.
    const q=await pool.query(`SELECT v.id AS vehicle_id,g.observed_at,g.latitude,g.longitude FROM vehicles v LEFT JOIN LATERAL (SELECT observed_at,latitude,longitude FROM gps_events WHERE organization_id=v.organization_id AND vehicle_id=v.id ORDER BY observed_at DESC,id DESC LIMIT $5) g ON true WHERE v.organization_id=$1 AND v.id=$2 AND ($3::uuid IS NOT NULL) AND ($4::boolean OR EXISTS(SELECT 1 FROM assignments a WHERE a.organization_id=v.organization_id AND a.vehicle_id=v.id AND a.driver_id=$3 AND a.active))`,[p.organization_id,id.data,p.id,p.role!=='DRIVER',p.role==='DRIVER'?1:50]);
    if(!q.rowCount)return fail(res,404,'NOT_FOUND');await audit(pool,p,'LOCATION_READ',res);res.json({items:q.rows.filter(row=>row.observed_at!==null).map(({observed_at,latitude,longitude})=>({observed_at,latitude,longitude}))});
  });
  router.get('/admin/audit',auth,async(_req,res)=>{const p=res.locals.principal as Principal;if(p.role!=='FLEET_ADMIN')return fail(res,403,'FORBIDDEN');const q=await pool.query('SELECT action,actor_id,request_id,created_at FROM audit_events WHERE organization_id=$1 ORDER BY created_at DESC,id DESC LIMIT 50',[p.organization_id]);res.json({items:q.rows});});
  router.use('/ops', auth, operationsRouter(pool));
  router.use('/tracking', auth, trackingRouter(pool));
  router.use('/ai', auth, aiRouter(pool,redis));
  router.use('/integrations', auth, integrationRouter());
  return router;
}

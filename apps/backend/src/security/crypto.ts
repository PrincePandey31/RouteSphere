import { createHmac, createHash, randomBytes, timingSafeEqual, scrypt } from 'node:crypto';
import { promisify } from 'node:util';
const derive = promisify(scrypt);
export const hashToken = (value: string) => createHash('sha256').update(value).digest('hex');
export const newRefresh = () => randomBytes(32).toString('base64url');
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${(await derive(password, salt, 64) as Buffer).toString('hex')}`;
}
export async function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash || !/^[a-f0-9]{128}$/.test(hash)) return false;
  return timingSafeEqual(await derive(password, salt, 64) as Buffer, Buffer.from(hash, 'hex'));
}
export type Claims = { sub: string; org: string; sid: string; exp: number; iat: number; iss: string; aud: string };
const enc = (data: unknown) => Buffer.from(JSON.stringify(data)).toString('base64url');
export function issueAccess(key: string, ids: Pick<Claims,'sub'|'org'|'sid'>, now = Math.floor(Date.now()/1000)) {
  const content = `${enc({alg:'HS256',typ:'JWT'})}.${enc({...ids,iss:'routesphere',aud:'routesphere-api',iat:now,exp:now+900})}`;
  return `${content}.${createHmac('sha256',key).update(content).digest('base64url')}`;
}
export function verifyAccess(key: string, token: string, now = Math.floor(Date.now()/1000)): Claims | null {
  try {
    const parts = token.split('.'); if (parts.length !== 3 || token.length > 2048) return null;
    const [header,payload,sig] = parts; if (!header || !payload || !sig) return null;
    const expected = createHmac('sha256',key).update(`${header}.${payload}`).digest();
    const actual = Buffer.from(sig,'base64url'); if (actual.length !== expected.length || !timingSafeEqual(actual,expected)) return null;
    const h = JSON.parse(Buffer.from(header,'base64url').toString());
    const c = JSON.parse(Buffer.from(payload,'base64url').toString());
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if(h.alg!=='HS256'||h.typ!=='JWT'||c.iss!=='routesphere'||c.aud!=='routesphere-api'||!Number.isInteger(c.exp)||!Number.isInteger(c.iat)||c.exp<=now||c.iat>now+5||c.exp-c.iat!==900||![c.sub,c.org,c.sid].every(v=>typeof v==='string'&&uuid.test(v))) return null;
    return c as Claims;
  } catch { return null; }
}

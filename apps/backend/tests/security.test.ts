import {describe,it,expect} from 'vitest';
import {hashPassword,checkPassword,issueAccess,verifyAccess,newRefresh,hashToken} from '../src/security/crypto.js';
import {shipmentScope,mayReadGps} from '../src/security/scope.js';
const key='a'.repeat(64), ids={sub:'00000000-0000-4000-8000-000000000001',org:'00000000-0000-4000-8000-000000000002',sid:'00000000-0000-4000-8000-000000000003'};
describe('Phase 2 crypto and scope',()=>{
 it('hashes and verifies passwords with random salts',async()=>{const a=await hashPassword('demo-password');expect(await checkPassword('demo-password',a)).toBe(true);expect(await checkPassword('wrong',a)).toBe(false);expect(await hashPassword('demo-password')).not.toBe(a);});
 it('rejects malformed hashes',async()=>expect(await checkPassword('a','invalid')).toBe(false));
 it('verifies signed token',()=>expect(verifyAccess(key,issueAccess(key,ids,100),101)).toMatchObject(ids));
 it('rejects expired token',()=>expect(verifyAccess(key,issueAccess(key,ids,100),1000)).toBeNull());
 it('rejects wrong signing key',()=>expect(verifyAccess('b'.repeat(64),issueAccess(key,ids,100),101)).toBeNull());
 it('rejects tampered signature',()=>{const t=issueAccess(key,ids,100);expect(verifyAccess(key,t.slice(0,t.lastIndexOf('.')+1)+'invalid',101)).toBeNull();});
 it('creates unique opaque refresh tokens',()=>{const a=newRefresh();expect(a).toHaveLength(43);expect(hashToken(a)).toHaveLength(64);expect(newRefresh()).not.toBe(a);});
 it('restricts shipment scopes',()=>{expect(shipmentScope('CUSTOMER')).toContain('customer_id');expect(shipmentScope('DRIVER')).toContain('a.active');expect(shipmentScope('WAREHOUSE_OPERATOR')).toContain('warehouse_members');expect(shipmentScope('DISPATCHER')).toBe('TRUE');});
 it('denies raw GPS to customer and warehouse',()=>{expect(mayReadGps('CUSTOMER')).toBe(false);expect(mayReadGps('WAREHOUSE_OPERATOR')).toBe(false);expect(mayReadGps('DRIVER')).toBe(true);});
});

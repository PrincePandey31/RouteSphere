import {describe,it,expect} from 'vitest';
import {canTransition,fitsCapacity,warehouseTransition,proofBytes} from '../src/operations/rules.js';
describe('shipment operations',()=>{
 it('accepts normal lifecycle transitions',()=>{expect(canTransition('CREATED','ASSIGNED')).toBe(true);expect(canTransition('ASSIGNED','IN_TRANSIT')).toBe(true);expect(canTransition('IN_TRANSIT','DELIVERED')).toBe(true);});
 it('rejects skipped stages',()=>{expect(canTransition('CREATED','DELIVERED')).toBe(false);expect(canTransition('ASSIGNED','DELIVERED')).toBe(false);});
 it('protects terminal states',()=>{expect(canTransition('DELIVERED','CREATED')).toBe(false);expect(canTransition('CANCELLED','ASSIGNED')).toBe(false);});
 it('permits cancellation before transit only',()=>{expect(canTransition('CREATED','CANCELLED')).toBe(true);expect(canTransition('ASSIGNED','CANCELLED')).toBe(true);expect(canTransition('IN_TRANSIT','CANCELLED')).toBe(false);});
 it('accepts exact vehicle capacity',()=>expect(fitsCapacity(1000,700,300)).toBe(true));
 it('rejects excessive load',()=>expect(fitsCapacity(1000,700,301)).toBe(false));
 it('rejects invalid weight values',()=>{expect(fitsCapacity(1000,0,-1)).toBe(false);expect(fitsCapacity(1000,0,NaN)).toBe(false);expect(fitsCapacity(1000,0,0.5)).toBe(false);});
 it('requires receipt before loading',()=>{expect(warehouseTransition('PENDING','RECEIVED','CREATED')).toBe(true);expect(warehouseTransition('PENDING','LOADED','ASSIGNED')).toBe(false);expect(warehouseTransition('RECEIVED','LOADED','ASSIGNED')).toBe(true);});
 it('rejects loading unassigned or terminal shipments',()=>{expect(warehouseTransition('RECEIVED','LOADED','CREATED')).toBe(false);expect(warehouseTransition('PENDING','RECEIVED','DELIVERED')).toBe(false);});
 it('validates canonical base64 and proof size',()=>{expect(proofBytes('aGVsbG8=')?.toString()).toBe('hello');expect(proofBytes('aGVsbG8')).toBeUndefined();expect(proofBytes('!!!!')).toBeUndefined();expect(proofBytes(Buffer.alloc(16385).toString('base64'))).toBeUndefined();});
});

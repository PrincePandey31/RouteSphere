import {describe,it,expect,afterEach} from 'vitest';
import {render,screen,cleanup} from '@testing-library/react';
import {allowedPath,tabsFor,shipmentActions,coordinate,freshness} from '../app/workspace/contracts';
import {PositionMap} from '../app/workspace/workspace';
afterEach(cleanup);
const uuid='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
describe('workspace contracts',()=>{
 it('hides fleet and raw GPS from customers and warehouse',()=>{expect(tabsFor('CUSTOMER')).toEqual(['Shipments']);expect(tabsFor('WAREHOUSE_OPERATOR')).not.toContain('Tracking');});
 it('allows driver tasks without dispatch operations',()=>{expect(tabsFor('DRIVER')).toEqual(['Shipments','Tracking']);expect(shipmentActions('DRIVER','CREATED','PENDING').assign).toBe(false);expect(shipmentActions('DRIVER','IN_TRANSIT','LOADED').proof).toBe(true);});
 it('requires warehouse load before departure',()=>{expect(shipmentActions('DRIVER','ASSIGNED','RECEIVED').depart).toBe(false);expect(shipmentActions('DRIVER','ASSIGNED','LOADED').depart).toBe(true);});
 it('does not expose terminal mutations',()=>{const a=shipmentActions('FLEET_ADMIN','DELIVERED','LOADED');expect(a.cancel||a.assign||a.deadline||a.depart||a.proof).toBe(false);expect(a.readProof).toBe(true);});
 it('allows exact scoped API paths',()=>{expect(allowedPath('POST',['ops','shipments',uuid,'assign'],new URLSearchParams())).toBe('ops/shipments/'+uuid+'/assign');expect(allowedPath('GET',['shipments'],new URLSearchParams('limit=25&offset=0'))).toBe('shipments?limit=25&offset=0');});
 it('rejects arbitrary paths, methods and malformed query',()=>{expect(allowedPath('GET',['auth','me'],new URLSearchParams())).toBeNull();expect(allowedPath('DELETE',['ops','shipments',uuid],new URLSearchParams())).toBeNull();expect(allowedPath('GET',['shipments'],new URLSearchParams('limit=1&limit=2'))).toBeNull();expect(allowedPath('GET',['..','shipments'],new URLSearchParams())).toBeNull();});
 it('validates coordinate limits',()=>{expect(coordinate('0',-90,90)).toBe(0);expect(()=>coordinate('91',-90,90)).toThrow();expect(()=>coordinate('',-90,90)).toThrow();});
 it('marks stale GPS explicitly',()=>{expect(freshness('2026-01-01T00:00:00Z',Date.parse('2026-01-01T00:16:00Z'))).toBe('Stale');expect(freshness(null)).toBe('No GPS');});
 it('renders empty position state',()=>{render(<PositionMap rows={[]}/>);expect(screen.getByText('No GPS positions available.')).toBeTruthy();});
 it('renders position and coordinate disclaimer',()=>{render(<PositionMap rows={[{id:uuid,registration:'DEMO-1',latitude:22.7,longitude:75.8,observed_at:'2026-01-01T00:00:00Z'}]}/>);expect(screen.getByRole('img',{name:'Schematic GPS positions'})).toBeTruthy();expect(screen.getByText(/DEMO-1 · 22.7/)).toBeTruthy();});
});

export type ShipmentStatus = 'CREATED'|'ASSIGNED'|'IN_TRANSIT'|'DELIVERED'|'CANCELLED';
export function canTransition(from:string,to:string):boolean {
  const allowed: Record<ShipmentStatus, readonly ShipmentStatus[]> = {
    CREATED:['ASSIGNED','CANCELLED'], ASSIGNED:['IN_TRANSIT','CANCELLED'], IN_TRANSIT:['DELIVERED'], DELIVERED:[], CANCELLED:[]
  };
  return (allowed[from as ShipmentStatus] ?? []).some(value=>value===to);
}
export function fitsCapacity(capacity:number, used:number, requested:number):boolean {
  // Inputs are bounded to integer grams by the API/database queries.
  return [capacity,used,requested].every(Number.isSafeInteger) && capacity>0 && used>=0 && requested>0 && used+requested<=capacity;
}
export function warehouseTransition(current:string,next:string,status:string):boolean {
  return (current==='PENDING' && next==='RECEIVED' && ['CREATED','ASSIGNED'].includes(status)) || (current==='RECEIVED' && next==='LOADED' && status==='ASSIGNED');
}
export function proofBytes(encoded:string):Buffer|undefined {
  if(!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || encoded.length%4!==0) return;
  const bytes=Buffer.from(encoded,'base64');
  if(bytes.length<1 || bytes.length>16384 || bytes.toString('base64')!==encoded) return;
  return bytes;
}

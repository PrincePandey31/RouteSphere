export const roles = ['FLEET_ADMIN','DISPATCHER','DRIVER','WAREHOUSE_OPERATOR','CUSTOMER'] as const;
export type Role = typeof roles[number];
export function shipmentScope(role: Role) {
  switch(role) {
    case 'FLEET_ADMIN': case 'DISPATCHER': return 'TRUE';
    case 'CUSTOMER': return 's.customer_id = $2';
    case 'DRIVER': return 'EXISTS (SELECT 1 FROM assignments a WHERE a.organization_id=s.organization_id AND a.shipment_id=s.id AND a.driver_id=$2 AND a.active)';
    case 'WAREHOUSE_OPERATOR': return 'EXISTS (SELECT 1 FROM warehouse_members m WHERE m.organization_id=s.organization_id AND m.warehouse_id=s.warehouse_id AND m.user_id=$2)';
    default: return 'FALSE';
  }
}
export function mayReadGps(role: Role) { return ['FLEET_ADMIN','DISPATCHER','DRIVER'].includes(role); }

export const SERVICE_NAMES: readonly ['postgres', 'redis', 'route', 'tracking', 'ai'];
export const PLATFORM_NAME: 'RouteSphere';
export type ServiceName = typeof SERVICE_NAMES[number];
export type CheckStatus = 'up' | 'down';
export type PlatformStatus = { name: string; phase: number; aiEnabled: boolean; status: 'ready' | 'degraded'; checks: Record<ServiceName, CheckStatus> };

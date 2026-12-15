import express from 'express';
import helmet from 'helmet';
import { randomUUID } from 'node:crypto';
import { PLATFORM_NAME, SERVICE_NAMES, type PlatformStatus, type ServiceName } from '@routesphere/contracts';

export type Probes = Record<ServiceName, () => Promise<boolean>>;
export function createApp(probes: Probes, security?: express.Router) {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use((req, res, next) => {
    const requestId = randomUUID();
    const started = Date.now();
    res.setHeader('X-Request-Id', requestId);
    res.setHeader('Cache-Control', 'no-store');
    res.on('finish', () => console.info(JSON.stringify({ requestId, method: req.method, status: res.statusCode, ms: Date.now() - started })));
    next();
  });
  app.use(express.json({ limit: '32kb' }));
  app.get('/health', (_req, res) => { res.json({ status: 'ok', service: 'api' }); });
  async function platform(): Promise<PlatformStatus> {
    const results = await Promise.all(SERVICE_NAMES.map(async name => {
      try { return [name, await probes[name]() ? 'up' : 'down'] as const; }
      catch { return [name, 'down'] as const; }
    }));
    const checks = Object.fromEntries(results) as PlatformStatus['checks'];
    return { name: PLATFORM_NAME, phase: 1, aiEnabled: false, status: results.every(([,v]) => v === 'up') ? 'ready' : 'degraded', checks };
  }
  app.get(['/ready', '/api/v1/platform'], async (_req, res) => {
    const state = await platform();
    res.status(state.status === 'ready' ? 200 : 503).json(state);
  });
  if (security) app.use('/api/v1', security);
  app.use((_req, res) => { res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Endpoint not found', requestId: res.getHeader('X-Request-Id') } }); });
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const status = typeof err === 'object' && err !== null && 'status' in err && err.status === 413 ? 413 : typeof err === 'object' && err !== null && 'status' in err && err.status === 400 ? 400 : 500;
    res.status(status).json({ error: { code: status === 500 ? 'INTERNAL_ERROR' : 'INVALID_REQUEST', message: status === 500 ? 'Unexpected server error' : 'Invalid request body', requestId: res.getHeader('X-Request-Id') } });
  });
  return app;
}

import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { Redis } from 'ioredis';
import { z } from 'zod';
import { createApp } from './app.js';
import { securityRouter } from './security/router.js';

dotenv.config({ path: fileURLToPath(new URL('../../../.env', import.meta.url)) });
const parsed = z.object({
  DATABASE_URL: z.string().url(), REDIS_URL: z.string().url(),
  AUTH_JWT_SECRET: z.string().min(64),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(5075),
  ROUTE_SERVICE_URL: z.string().url().default('http://127.0.0.1:8171'),
  TRACKING_SERVICE_URL: z.string().url().default('http://127.0.0.1:8172'),
  AI_SERVICE_URL: z.string().url().default('http://127.0.0.1:8173'),
}).safeParse(process.env);
if (!parsed.success) { console.error('Invalid service configuration. Check root .env.'); process.exit(1); }
const env = parsed.data;
const pool = new pg.Pool({ connectionString: env.DATABASE_URL, max: 3, connectionTimeoutMillis: 1500, query_timeout: 1500, statement_timeout: 1500 });
pool.on('error', () => console.warn('PostgreSQL idle connection error'));
const redis = new Redis(env.REDIS_URL, { connectTimeout: 1500, commandTimeout: 1500, maxRetriesPerRequest: 1, enableOfflineQueue: false, retryStrategy: n => Math.min(n * 200, 2000) });
redis.on('error', () => { /* readiness reports dependency failure without secrets */ });
async function httpReady(url: string) {
  const response = await fetch(new URL('/ready', url), { signal: AbortSignal.timeout(1500), redirect: 'error' });
  return response.ok;
}
const app = createApp({
  postgres: async () => { await pool.query('SELECT 1'); return true; },
  redis: async () => (await redis.ping()) === 'PONG',
  route: () => httpReady(env.ROUTE_SERVICE_URL),
  tracking: () => httpReady(env.TRACKING_SERVICE_URL),
  ai: () => httpReady(env.AI_SERVICE_URL),
}, securityRouter(pool, redis, env.AUTH_JWT_SECRET));
const server = app.listen(env.API_PORT, process.env.API_HOST || '127.0.0.1', () => console.info(`RouteSphere API listening on ${env.API_PORT}`));
let stopping = false;
function shutdown() {
  if (stopping) return;
  stopping = true;
  const timer = setTimeout(() => process.exit(1), 5000); timer.unref();
  server.close(async () => { redis.disconnect(); await pool.end(); clearTimeout(timer); });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

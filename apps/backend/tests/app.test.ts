import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp, type Probes } from '../src/app.js';
const up = async () => true;
const probes: Probes = { postgres: up, redis: up, route: up, tracking: up, ai: up };
describe('foundation API', () => {
  it('reports liveness', async () => { const r = await request(createApp(probes)).get('/health'); expect(r.status).toBe(200); expect(r.headers['x-request-id']).toBeTruthy(); });
  it('reports dependency readiness', async () => { const r = await request(createApp(probes)).get('/api/v1/platform'); expect(r.status).toBe(200); expect(r.body).toMatchObject({phase:1, aiEnabled:false, status:'ready'}); });
  it('fails safely on unavailable dependency', async () => { const r = await request(createApp({...probes, postgres: async () => {throw new Error('private connection string');}})).get('/ready'); expect(r.status).toBe(503); expect(r.body.checks.postgres).toBe('down'); expect(r.text).not.toContain('private connection string'); });
  it('returns safe 404', async () => { const r = await request(createApp(probes)).get('/unknown'); expect(r.status).toBe(404); expect(r.body.error.code).toBe('NOT_FOUND'); });
  it('rejects malformed JSON', async () => { const r = await request(createApp(probes)).post('/unknown').set('Content-Type','application/json').send('{'); expect(r.status).toBe(400); expect(r.body.error.code).toBe('INVALID_REQUEST'); });
});

export const dynamic = 'force-dynamic';
export async function GET() {
  const base = process.env.ROUTESPHERE_API_URL || 'http://127.0.0.1:5075';
  try {
    const r = await fetch(new URL('/api/v1/platform', base), { cache: 'no-store', signal: AbortSignal.timeout(5000), redirect: 'error' });
    if (r.status !== 200 && r.status !== 503) throw new Error('Unexpected response');
    return Response.json(await r.json(), { status: r.status, headers: { 'Cache-Control':'no-store' } });
  } catch { return Response.json({error:{code:'API_UNAVAILABLE'}}, {status:502, headers:{'Cache-Control':'no-store'}}); }
}

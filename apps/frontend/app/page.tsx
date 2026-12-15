'use client';
import { useState } from 'react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { type PlatformStatus } from '@routesphere/contracts';
import { StatusPanel } from './status-panel';
async function loadStatus(): Promise<PlatformStatus> {
  const r = await fetch('/api/platform/health', { cache: 'no-store' });
  const data = await r.json();
  if ((r.status !== 200 && r.status !== 503) || !data.checks) throw new Error('API unavailable');
  return data;
}
function Dashboard() {
  const q = useQuery({ queryKey: ['platform'], queryFn: loadStatus, refetchInterval: 15000, retry: false });
  return <main className="mx-auto max-w-6xl px-5 py-12 sm:px-10"><header className="mb-10 flex flex-wrap items-center justify-between gap-5"><div><p className="text-sm font-semibold uppercase tracking-widest text-teal-800">RouteSphere / Development workspace</p><h1 className="mt-2 text-4xl font-bold tracking-tight">Logistics command center</h1><p className="mt-3 text-slate-600">Platform health · <a className="font-semibold text-teal-800 underline" href="/login">Open logistics workspace</a></p><a href="/login" className="mt-3 inline-block text-teal-800 underline">Open Phase 2 secure workspace</a></div><button onClick={() => void q.refetch()} disabled={q.isFetching} className="rounded-lg bg-teal-800 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">{q.isFetching ? 'Checking…' : 'Refresh status'}</button></header>
  {q.isPending ? <p role="status">Checking service connectivity…</p> : q.isError ? <p role="alert" className="rounded-xl bg-white p-6">API unavailable. Start the backend and retry.</p> : <StatusPanel data={q.data} />}
  <section className="mt-10"><h2 className="text-xl font-bold">Operational modules</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{['Shipments','Fleet and drivers','Warehouse','Routes and GPS','Dispatch and delivery','AI assistant'].map(name => <article key={name} className="rounded-xl border border-slate-200 bg-white p-5"><h3 className="font-semibold">{name}</h3><p className="mt-2 text-sm text-slate-500">Open workspace for role-specific access (AI planned)</p></article>)}</div></section></main>;
}
export default function Page(){const [client] = useState(() => new QueryClient()); return <QueryClientProvider client={client}><Dashboard /></QueryClientProvider>;}

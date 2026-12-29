import type { APIRoute } from 'astro';
import { dayStats } from '../../../lib/activityview';

// Podaci za grafikon „Pregled aktivnosti“ (samo administrator, proverava middleware): ?p=7 | 30 | raz&od=&do=
export const GET: APIRoute = async ({ url, locals }) => {
  const db = (locals as any).runtime?.env?.DB;
  if (!db) return new Response('Baza nije povezana', { status: 503 });
  return Response.json(await dayStats(db, url.searchParams), { headers: { 'Cache-Control': 'no-store' } });
};

import type { APIRoute } from 'astro';
import { getNotices, markRead } from '../../../lib/notify';

const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });

// GET ?v=oznaka: 204 dok se ništa nije promenilo, inače celo stanje.
export const GET: APIRoute = async ({ url, locals }) => {
  const db = (locals as any).runtime?.env?.DB;
  if (!db || !locals.admin) return json({ ok: false }, 503);
  const d = await getNotices(db, locals.admin.id, url.searchParams.get('v') ?? '');
  return d ? json(d) : new Response(null, { status: 204 });
};

// POST { upto }: korisnik je video obaveštenja do tog broja. Nalog je uvek iz sesije, nikad iz zahteva.
export const POST: APIRoute = async ({ request, locals }) => {
  const db = (locals as any).runtime?.env?.DB;
  if (!db || !locals.admin) return json({ ok: false }, 503);
  if (!(request.headers.get('Content-Type') ?? '').startsWith('application/json')) return json({ ok: false }, 415);
  const upto = await request.json().then((b: any) => b?.upto, () => null);
  if (!Number.isInteger(upto) || upto < 1) return json({ ok: false }, 400);
  await markRead(db, locals.admin.id, upto);
  return json(await getNotices(db, locals.admin.id));
};

import type { APIRoute } from 'astro';
import { searchIndex } from '../../../lib/searchindex';

// Spisak za globalnu pretragu, prema ulozi prijavljenog korisnika. Ne prima pojam za pretragu, pa nema šta ni da se zabeleži.
export const GET: APIRoute = async ({ locals }) => {
  const db = (locals as any).runtime?.env?.DB, me = locals.admin;
  if (!db || !me) return new Response('Baza nije povezana', { status: 503 });
  return Response.json(await searchIndex(db, me.role), { headers: { 'Cache-Control': 'no-store' } });
};

import type { APIRoute } from 'astro';

// Slika iz baze: /foto/12/t (sličica) ili /foto/12/f (puna veličina).
export const GET: APIRoute = async ({ params, locals }) => {
  const db = (locals as any).runtime?.env?.DB;
  const id = Number(params.id);
  if (!db || !Number.isInteger(id) || (params.size !== 't' && params.size !== 'f')) return new Response('Not found', { status: 404 });

  const col = params.size === 't' ? 'thumb' : 'full';
  const row = await db.prepare(`SELECT ${col} AS d FROM photos WHERE id = ?`).bind(id).first();
  if (!row) return new Response('Not found', { status: 404 });

  const bin = atob(row.d);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

  return new Response(bytes, {
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
};

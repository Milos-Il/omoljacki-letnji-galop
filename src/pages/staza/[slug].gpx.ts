import type { APIRoute } from 'astro';

export const GET: APIRoute = async ({ params, locals, url }) => {
  const db = (locals as any).runtime?.env?.DB;
  const slug = params.slug ?? '';
  if (!db || !/^[a-z0-9-]{1,60}$/.test(slug)) return new Response('Not found', { status: 404 });
  const row = await db
    .prepare('SELECT r.gpx FROM routes r JOIN distances d ON d.id = r.distance_id WHERE d.slug = ?')
    .bind(slug)
    .first();
  if (!row) return new Response('Not found', { status: 404 });
  const headers: Record<string, string> = {
    'Content-Type': 'application/gpx+xml; charset=utf-8',
    'Cache-Control': 'public, max-age=300',
    'X-Content-Type-Options': 'nosniff',
  };
  if (url.searchParams.has('dl')) headers['Content-Disposition'] = `attachment; filename="omoljacki-letnji-galop-${slug}.gpx"`;
  return new Response(row.gpx, { headers });
};

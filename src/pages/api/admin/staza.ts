import type { APIRoute } from 'astro';
import { str } from '../../../lib/util';

const MAX = 800_000;
const ALLOWED = new Set(['gpx', 'metadata', 'name', 'trk', 'trkseg', 'trkpt', 'ele']);
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
const num = (fd: FormData, k: string) => {
  const v = Number(fd.get(k));
  return Number.isFinite(v) ? v : null;
};

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  const fd = await request.formData();
  const action = str(fd, 'action', 10);
  const slug = str(fd, 'slug', 60);
  const d: any = db ? await db.prepare('SELECT id FROM distances WHERE slug = ?').bind(slug).first() : null;

  if (action === 'delete') {
    if (d) await db.prepare('DELETE FROM routes WHERE distance_id = ?').bind(d.id).run();
    return redirect('/dashboard/trka?msg=deleted#staza', 303);
  }

  if (action !== 'upload' || !d) return json({ ok: false, error: 'invalid' }, 400);
  const file = fd.get('gpx');
  if (!(file instanceof File) || file.size === 0 || file.size > MAX) return json({ ok: false, error: 'size' }, 400);
  const gpx = await file.text();

  // Prihvata se samo GPX koji je napravio dashboard: poznate oznake, bez skripti i spoljnih sadržaja.
  const tags = [...gpx.matchAll(/<\/?([A-Za-z0-9]+)/g)].map((m) => m[1]);
  if (!/^<\?xml[^>]*\?>\s*<gpx[\s>]/.test(gpx) || !/<\/gpx>\s*$/.test(gpx) || gpx.includes('<!') || tags.some((t) => !ALLOWED.has(t))) {
    return json({ ok: false, error: 'format' }, 400);
  }
  const points = (gpx.match(/<trkpt /g) || []).length;
  const km = num(fd, 'km'), gain = num(fd, 'gain'), loss = num(fd, 'loss'), lo = num(fd, 'lo'), hi = num(fd, 'hi');
  if (points < 2 || km == null || km <= 0 || km > 500) return json({ ok: false, error: 'format' }, 400);

  await db
    .prepare(
      `INSERT INTO routes (distance_id, gpx, points, km, gain, loss, lo, hi, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT(distance_id) DO UPDATE SET gpx = excluded.gpx, points = excluded.points, km = excluded.km,
         gain = excluded.gain, loss = excluded.loss, lo = excluded.lo, hi = excluded.hi, updated_at = datetime('now')`,
    )
    .bind(d.id, gpx, points, km, gain, loss, lo, hi)
    .run();
  return json({ ok: true });
};

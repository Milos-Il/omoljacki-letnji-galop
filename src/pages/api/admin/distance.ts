import type { APIRoute } from 'astro';
import { int, str } from '../../../lib/util';
import { slugify } from '../../../lib/db';
import { backfillBibs } from '../../../lib/bib';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  const back = (q: string) => redirect(`/dashboard/trka?${q}#distance`, 303);
  if (!db) return back('err=db');

  const fd = await request.formData();
  const action = str(fd, 'action', 10);
  const id = int(fd, 'id');

  if (action === 'delete' && id != null) {
    const used = await db.prepare('SELECT COUNT(*) AS n FROM registrations WHERE distance_id = ?').bind(id).first();
    if (used?.n > 0) return back('err=used');
    await db.batch([
      db.prepare('DELETE FROM photo_races WHERE distance_id = ?').bind(id),
      db.prepare('DELETE FROM distances WHERE id = ?').bind(id),
    ]);
    return back('msg=deleted');
  }

  const name = str(fd, 'name', 40);
  const label = str(fd, 'label', 60);
  const distance = str(fd, 'distance', 30);
  const cutoff = str(fd, 'cutoff', 30);
  const feeRaw = str(fd, 'fee', 9);
  const fee = feeRaw === '' ? null : /^\d+$/.test(feeRaw) ? Number(feeRaw) : NaN;
  const sort = int(fd, 'sort') ?? 0;
  const bibRaw = str(fd, 'bib_start', 7);
  const bibStart = bibRaw === '' ? null : /^\d+$/.test(bibRaw) && Number(bibRaw) >= 1 ? Number(bibRaw) : NaN;

  if (!name || (fee !== null && Number.isNaN(fee)) || Number.isNaN(bibStart)) return back('err=invalid');

  if (action === 'save' && id != null) {
    await db
      .prepare('UPDATE distances SET name = ?, label = ?, distance = ?, cutoff = ?, fee = ?, sort = ?, bib_start = ? WHERE id = ?')
      .bind(name, label, distance, cutoff, fee, sort, bibStart, id)
      .run();
    if (bibStart != null) await backfillBibs(db, id);
    return back('msg=saved');
  }

  if (action === 'add') {
    const base = slugify(name);
    let slug = base;
    for (let i = 2; i < 50; i++) {
      const taken = await db.prepare('SELECT id FROM distances WHERE slug = ?').bind(slug).first();
      if (!taken) break;
      slug = `${base}-${i}`;
    }
    await db
      .prepare('INSERT INTO distances (slug, name, label, distance, cutoff, fee, sort, bib_start) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(slug, name, label, distance || name, cutoff, fee, sort, bibStart)
      .run();
    return back('msg=saved');
  }

  return back('err=invalid');
};

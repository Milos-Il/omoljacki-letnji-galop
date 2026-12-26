import type { APIRoute } from 'astro';
import { int, str } from '../../../lib/util';
import { slugify } from '../../../lib/db';
import { SMALL, saveVersions } from '../../../lib/images';
import { backfillBibs } from '../../../lib/bib';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  const back = (q: string) => redirect(`/dashboard/trka?${q}#distance`, 303);
  if (!db) return back('err=db');

  const fd = await request.formData();
  const action = str(fd, 'action', 10);
  const id = int(fd, 'id');

  if (action === 'delete' && id != null) {
    const gone: any = await db.prepare('SELECT slug FROM distances WHERE id = ?').bind(id).first();
    const used = await db.prepare('SELECT COUNT(*) AS n FROM registrations WHERE distance_id = ?').bind(id).first();
    if (used?.n > 0) return back('err=used');
    await db.batch([
      db.prepare('DELETE FROM photo_races WHERE distance_id = ?').bind(id),
      db.prepare('DELETE FROM routes WHERE distance_id = ?').bind(id),
      db.prepare('DELETE FROM site_images WHERE key IN (?, ?)').bind(`race_${gone?.slug}_img`, `race_${gone?.slug}_img${SMALL}`),
      db.prepare('DELETE FROM distances WHERE id = ?').bind(id),
    ]);
    await saveVersions(db);
    return back('msg=deleted');
  }

  const name = str(fd, 'name', 40);
  const label = str(fd, 'label', 60);
  const distance = str(fd, 'distance', 30);
  const cutoff = str(fd, 'cutoff', 30);
  // Kotizacija: dozvoljeno i '1.500', '1 500' ili '1500 RSD' (uzimaju se samo cifre).
  const feeRaw = str(fd, 'fee', 20).replace(/\s*(rsd|din\.?)\s*$/i, '').replace(/[ .,]/g, '');
  const fee = feeRaw === '' ? null : /^\d{1,9}$/.test(feeRaw) ? Number(feeRaw) : NaN;
  const sort = int(fd, 'sort') ?? 0;
  // Početni broj može da počinje nulom: '0', '000', '0001'... Širina unosa određuje broj cifara pri prikazu.
  const bibRaw = str(fd, 'bib_start', 7);
  const bibStart = bibRaw === '' ? null : /^\d{1,7}$/.test(bibRaw) ? Number(bibRaw) : NaN;
  const bibPad = bibRaw === '' ? 0 : bibRaw.length;

  // Polje vis_set postoji samo u obrascu sa prekidačem; bez njega se vidljivost ne menja.
  const visible = fd.get('vis_set') === null ? null : str(fd, 'visible', 3) === 'on' ? 1 : 0;

  if (!name || (fee !== null && Number.isNaN(fee)) || Number.isNaN(bibStart)) return back('err=invalid');

  if (action === 'save' && id != null) {
    const old: any = await db.prepare('SELECT bib_start FROM distances WHERE id = ?').bind(id).first();
    await db
      .prepare('UPDATE distances SET name = ?, label = ?, distance = ?, cutoff = ?, fee = ?, sort = ?, bib_start = ?, bib_pad = ?, visible = COALESCE(?, visible) WHERE id = ?')
      .bind(name, label, distance, cutoff, fee, sort, bibStart, bibPad, visible, id)
      .run();
    // Promenjen početni broj: postojeći brojevi se pomeraju za istu razliku (200 -> 2000 znači 200..205 postaje 2000..2005).
    if (old?.bib_start != null && bibStart != null && old.bib_start !== bibStart) {
      const delta = bibStart - old.bib_start;
      const m: any = await db.prepare('SELECT MIN(bib) AS lo FROM registrations WHERE distance_id = ? AND bib IS NOT NULL').bind(id).first();
      if (m?.lo != null && m.lo + delta >= 0) {
        // Preko negativnih privremenih vrednosti da jedinstvenost ne smeta tokom pomeranja.
        await db.batch([
          db.prepare('UPDATE registrations SET bib = -bib - 1 WHERE distance_id = ? AND bib IS NOT NULL').bind(id),
          db.prepare('UPDATE registrations SET bib = -bib - 1 + ? WHERE distance_id = ? AND bib < 0').bind(delta, id),
        ]);
      }
    }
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
      .prepare('INSERT INTO distances (slug, name, label, distance, cutoff, fee, sort, bib_start, bib_pad, visible) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(slug, name, label, distance || name, cutoff, fee, sort, bibStart, bibPad, visible ?? 1)
      .run();
    return back('msg=saved');
  }

  return back('err=invalid');
};

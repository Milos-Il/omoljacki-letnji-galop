import type { APIRoute } from 'astro';
import { CHANGED, diff, log, panel, still, SYSTEM } from '../../../lib/activity';
import { fmtBib, int, rsd, srPlural, str } from '../../../lib/util';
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
  const who = panel(locals);

  if (action === 'delete' && id != null) {
    const gone: any = await db.prepare('SELECT slug, name FROM distances WHERE id = ?').bind(id).first();
    if (!gone) return back('msg=deleted');
    const used = await db.prepare('SELECT COUNT(*) AS n FROM registrations WHERE distance_id = ?').bind(id).first();
    if (used?.n > 0) return back('err=used');
    await db.batch([
      db.prepare('DELETE FROM photo_races WHERE distance_id = ?').bind(id),
      db.prepare('DELETE FROM routes WHERE distance_id = ?').bind(id),
      db.prepare('DELETE FROM site_images WHERE key IN (?, ?)').bind(`race_${gone?.slug}_img`, `race_${gone?.slug}_img${SMALL}`),
      db.prepare('DELETE FROM distances WHERE id = ?').bind(id),
      log(db, who, { type: 'race.delete', text: gone.name, race: { id, name: gone.name }, obj: ['distanca', id] }, CHANGED),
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
    const old: any = await db.prepare('SELECT * FROM distances WHERE id = ?').bind(id).first();
    if (!old) return back('err=invalid');
    const now: any = { name, label, distance, cutoff, fee, sort, bib_start: bibStart, bib_pad: bibPad, visible: visible ?? old.visible };
    const keys = Object.keys(now);
    if (keys.some((k) => (old[k] ?? null) !== now[k])) {
      const start = (d: any) => (d.bib_start == null ? 'Nije unet' : fmtBib(d.bib_start, d.bib_pad));
      const changes = diff({ ...old, start: start(old) }, { ...now, start: start(now) }, [
        ['name', 'Naziv'], ['label', 'Oznaka'], ['distance', 'Dužina'], ['cutoff', 'Vremenski limit'], ['fee', 'Kotizacija', (v) => (v == null ? 'Nije uneta' : v === 0 ? 'Besplatno' : rsd(v))],
        ['start', 'Početni startni broj'], ['sort', 'Redosled'], ['visible', 'Prikaz na sajtu', (v) => (v ? 'Prikazana' : 'Sakrivena')],
      ]);
      const stmts = [db.prepare(`UPDATE distances SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`).bind(...keys.map((k) => now[k]), id)];
      // Promenjen početni broj: postojeći brojevi se pomeraju za istu razliku (200 -> 2000 znači 200..205 postaje 2000..2005).
      let shifted = 0;
      if (old.bib_start != null && bibStart != null && old.bib_start !== bibStart) {
        const delta = bibStart - old.bib_start;
        const m: any = await db.prepare('SELECT MIN(bib) AS lo, COUNT(*) AS n FROM registrations WHERE distance_id = ? AND bib IS NOT NULL').bind(id).first();
        if (m?.lo != null && m.lo + delta >= 0) {
          shifted = m.n;
          // Preko negativnih privremenih vrednosti da jedinstvenost ne smeta tokom pomeranja.
          stmts.push(
            db.prepare('UPDATE registrations SET bib = -bib - 1 WHERE distance_id = ? AND bib IS NOT NULL').bind(id),
            db.prepare('UPDATE registrations SET bib = -bib - 1 + ? WHERE distance_id = ? AND bib < 0').bind(delta, id),
          );
        }
      }
      const note = shifted ? `Pomereno je ${shifted} ${srPlural(shifted, 'startni broj', 'startna broja', 'startnih brojeva')}.` : undefined;
      await db.batch([log(db, who, { type: 'race.edit', text: name, race: { id, name }, obj: ['distanca', id], changes, extra: { note } }, still('distances', id, old, keys)), ...stmts]);
    }
    if (bibStart != null) {
      const n = await backfillBibs(db, id);
      if (n) await log(db, SYSTEM, { type: 'sys.bibs', text: `${name} · ${n} ${srPlural(n, 'prijava', 'prijave', 'prijava')}`, n, race: { id, name }, obj: ['distanca', id] }).run();
    }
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
    await db.batch([
      db
        .prepare('INSERT INTO distances (slug, name, label, distance, cutoff, fee, sort, bib_start, bib_pad, visible) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(slug, name, label, distance || name, cutoff, fee, sort, bibStart, bibPad, visible ?? 1),
      log(db, who, { type: 'race.add', text: [name, fee && rsd(fee)].filter(Boolean).join(' · '), race: { id: null, name }, obj: ['distanca', null] }, CHANGED),
    ]);
    return back('msg=saved');
  }

  return back('err=invalid');
};

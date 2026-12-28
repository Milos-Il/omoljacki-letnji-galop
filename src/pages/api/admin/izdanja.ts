import type { APIRoute } from 'astro';
import { CHANGED, diff, log, panel, still } from '../../../lib/activity';
import { int, srPlural, str } from '../../../lib/util';

// Izdanja i njihove trke (arhiva rezultata). Rezultati se ovde samo brišu, zajedno sa trkom ili izdanjem.
export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  const back = (q: string) => redirect(`/dashboard/rezultati?${q}`, 303);
  if (!db) return back('err=db');

  const fd = await request.formData();
  const action = str(fd, 'action', 10);
  const id = int(fd, 'id');
  const who = panel(locals);
  const dup = (e: unknown) => /UNIQUE/i.test(String(e));

  if (str(fd, 'kind', 10) === 'race') {
    if (action === 'delete' && id != null) {
      const old: any = await db.prepare(RACE).bind(id).first();
      if (!old) return back('msg=deleted');
      await db.batch([
        db.prepare('DELETE FROM results WHERE race_id = ?').bind(id),
        db.prepare('DELETE FROM result_races WHERE id = ?').bind(id),
        log(db, who, { type: 'res.race.delete', text: `${old.name}, ${old.year} · ${old.n} ${srPlural(old.n, 'rezultat', 'rezultata', 'rezultata')}`, race: { id: null, name: old.name }, obj: ['rezultati', id] }, CHANGED),
      ]);
      return back('msg=deleted');
    }
    const name = str(fd, 'name', 60);
    const sort = int(fd, 'sort') ?? 0;
    const src = str(fd, 'source_url', 500);
    const names = str(fd, 'names', 3) === 'on' ? 1 : 0;
    if (!name) return back('err=invalid');
    if (src && !isWeb(src)) return back('err=src');
    try {
      if (action === 'add') {
        const edition = int(fd, 'edition_id');
        // Upis samo ako izdanje još postoji (moglo je da bude obrisano u drugom prozoru).
        const ed: any = await db.prepare('SELECT year FROM result_editions WHERE id = ?').bind(edition).first();
        const [r] = await db.batch([
          db.prepare('INSERT INTO result_races (edition_id, name, sort, source_url, names) SELECT id, ?, ?, ?, ? FROM result_editions WHERE id = ?').bind(name, sort, src, names, edition),
          log(db, who, { type: 'res.race.add', text: `${name}, ${ed?.year}`, race: { id: null, name }, obj: ['rezultati', null] }, CHANGED),
        ]);
        return back(r.meta.changes ? 'msg=saved' : 'err=invalid');
      }
      if (action === 'save' && id != null) {
        const old: any = await db.prepare(RACE).bind(id).first();
        if (!old) return back('err=invalid');
        const changes = diff(old, { name, sort, source_url: src, names }, [['name', 'Naziv'], ['names', 'Imena takmičara', (v) => (v ? 'Prikazana' : 'Sakrivena')], ['source_url', 'Adresa izvora'], ['sort', 'Redosled']]);
        if (changes.length) {
          await db.batch([
            log(db, who, { type: 'res.race.edit', text: `${name}, ${old.year}`, race: { id: null, name }, obj: ['rezultati', id], changes }, still('result_races', id, old, ['name', 'sort', 'source_url', 'names'])),
            db.prepare('UPDATE result_races SET name = ?, sort = ?, source_url = ?, names = ? WHERE id = ?').bind(name, sort, src, names, id),
          ]);
        }
        return back('msg=saved');
      }
    } catch (e) {
      if (dup(e)) return back('err=racename');
      throw e;
    }
    return back('err=invalid');
  }

  if (action === 'delete' && id != null) {
    const old: any = await db.prepare('SELECT e.year, (SELECT COUNT(*) FROM result_races r WHERE r.edition_id = e.id) AS n FROM result_editions e WHERE e.id = ?').bind(id).first();
    if (!old) return back('msg=deleted');
    await db.batch([
      db.prepare('DELETE FROM results WHERE race_id IN (SELECT id FROM result_races WHERE edition_id = ?)').bind(id),
      db.prepare('DELETE FROM result_races WHERE edition_id = ?').bind(id),
      db.prepare('DELETE FROM result_editions WHERE id = ?').bind(id),
      log(db, who, { type: 'res.edition.delete', text: `${old.year} · ${old.n} ${srPlural(old.n, 'trka', 'trke', 'trka')}`, obj: ['izdanje', id] }, CHANGED),
    ]);
    return back('msg=deleted');
  }
  const year = int(fd, 'year');
  const name = str(fd, 'name', 80);
  if (year == null || year < 2000 || year > 2100) return back('err=year');
  try {
    if (action === 'add') {
      await db.batch([db.prepare('INSERT INTO result_editions (year, name) VALUES (?, ?)').bind(year, name), log(db, who, { type: 'res.edition.add', text: [year, name].filter(Boolean).join(', '), obj: ['izdanje', null] }, CHANGED)]);
      return back('msg=saved');
    }
    if (action === 'save' && id != null) {
      const old: any = await db.prepare('SELECT year, name FROM result_editions WHERE id = ?').bind(id).first();
      if (!old) return back('err=invalid');
      const changes = diff(old, { year, name }, [['year', 'Godina'], ['name', 'Naziv']]);
      if (changes.length) {
        await db.batch([
          log(db, who, { type: 'res.edition.edit', text: [year, name].filter(Boolean).join(', '), obj: ['izdanje', id], changes }, still('result_editions', id, old, ['year', 'name'])),
          db.prepare('UPDATE result_editions SET year = ?, name = ? WHERE id = ?').bind(year, name, id),
        ]);
      }
      return back('msg=saved');
    }
  } catch (e) {
    if (dup(e)) return back('err=yeartaken');
    throw e;
  }
  return back('err=invalid');
};

const RACE = 'SELECT r.name, r.sort, r.source_url, r.names, e.year, (SELECT COUNT(*) FROM results x WHERE x.race_id = r.id AND x.live = 0) AS n FROM result_races r JOIN result_editions e ON e.id = r.edition_id WHERE r.id = ?';

function isWeb(v: string): boolean {
  try {
    return /^https?:$/.test(new URL(v).protocol) && /^https?:\/\//i.test(v);
  } catch {
    return false;
  }
}

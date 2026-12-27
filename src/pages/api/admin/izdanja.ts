import type { APIRoute } from 'astro';
import { int, str } from '../../../lib/util';

// Izdanja i njihove trke (arhiva rezultata). Rezultati se ovde samo brišu, zajedno sa trkom ili izdanjem.
export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  const back = (q: string) => redirect(`/dashboard/rezultati?${q}`, 303);
  if (!db) return back('err=db');

  const fd = await request.formData();
  const action = str(fd, 'action', 10);
  const id = int(fd, 'id');
  const dup = (e: unknown) => /UNIQUE/i.test(String(e));

  if (str(fd, 'kind', 10) === 'race') {
    if (action === 'delete' && id != null) {
      await db.batch([db.prepare('DELETE FROM results WHERE race_id = ?').bind(id), db.prepare('DELETE FROM result_races WHERE id = ?').bind(id)]);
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
        const r = await db
          .prepare('INSERT INTO result_races (edition_id, name, sort, source_url, names) SELECT id, ?, ?, ?, ? FROM result_editions WHERE id = ?')
          .bind(name, sort, src, names, edition)
          .run();
        return back(r.meta.changes ? 'msg=saved' : 'err=invalid');
      }
      if (action === 'save' && id != null) {
        const r = await db.prepare('UPDATE result_races SET name = ?, sort = ?, source_url = ?, names = ? WHERE id = ?').bind(name, sort, src, names, id).run();
        return back(r.meta.changes ? 'msg=saved' : 'err=invalid');
      }
    } catch (e) {
      if (dup(e)) return back('err=racename');
      throw e;
    }
    return back('err=invalid');
  }

  if (action === 'delete' && id != null) {
    await db.batch([
      db.prepare('DELETE FROM results WHERE race_id IN (SELECT id FROM result_races WHERE edition_id = ?)').bind(id),
      db.prepare('DELETE FROM result_races WHERE edition_id = ?').bind(id),
      db.prepare('DELETE FROM result_editions WHERE id = ?').bind(id),
    ]);
    return back('msg=deleted');
  }
  const year = int(fd, 'year');
  const name = str(fd, 'name', 80);
  if (year == null || year < 2000 || year > 2100) return back('err=year');
  try {
    if (action === 'add') {
      await db.prepare('INSERT INTO result_editions (year, name) VALUES (?, ?)').bind(year, name).run();
      return back('msg=saved');
    }
    if (action === 'save' && id != null) {
      const r = await db.prepare('UPDATE result_editions SET year = ?, name = ? WHERE id = ?').bind(year, name, id).run();
      return back(r.meta.changes ? 'msg=saved' : 'err=invalid');
    }
  } catch (e) {
    if (dup(e)) return back('err=yeartaken');
    throw e;
  }
  return back('err=invalid');
};

function isWeb(v: string): boolean {
  try {
    return /^https?:$/.test(new URL(v).protocol) && /^https?:\/\//i.test(v);
  } catch {
    return false;
  }
}

import type { APIRoute } from 'astro';
import { CHANGED, diff, log, panel, still } from '../../../lib/activity';
import { countPhotos, int, str } from '../../../lib/util';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  const back = (q: string) => redirect(`/dashboard/galerija?${q}`, 303);
  if (!db) return back('err=db');

  const fd = await request.formData();
  const action = str(fd, 'action', 10);
  const id = int(fd, 'id');
  const cur = int(fd, 'cur'); // album koji je trenutno otvoren u panelu ostaje otvoren
  const keep = cur != null ? `&album=${cur}` : '';

  const who = panel(locals);
  if (action === 'delete' && id != null) {
    const old: any = await db.prepare('SELECT title, year, (SELECT COUNT(*) FROM photos p WHERE p.album_id = albums.id) AS n FROM albums WHERE id = ?').bind(id).first();
    if (!old) return back(`msg=deleted${keep}`);
    await db.batch([
      db.prepare('DELETE FROM photo_races WHERE photo_id IN (SELECT id FROM photos WHERE album_id = ?)').bind(id),
      db.prepare('DELETE FROM photos WHERE album_id = ?').bind(id),
      db.prepare('DELETE FROM albums WHERE id = ?').bind(id),
      log(db, who, { type: 'album.delete', text: `${old.title}, ${old.year} · ${countPhotos(old.n)}`, obj: ['album', id] }, CHANGED),
    ]);
    return back(`msg=deleted${keep}`);
  }

  const title = str(fd, 'title', 80);
  const year = int(fd, 'year');
  if (!title || year == null || year < 2000 || year > 2100) return back('err=invalid');

  if (action === 'add') {
    const [r] = await db.batch([db.prepare('INSERT INTO albums (year, title) VALUES (?, ?)').bind(year, title), log(db, who, { type: 'album.add', text: `${title}, ${year}`, obj: ['album', null] }, CHANGED)]);
    return back(`msg=saved&album=${r.meta.last_row_id}`);
  }
  if (action === 'save' && id != null) {
    const old: any = await db.prepare('SELECT year, title FROM albums WHERE id = ?').bind(id).first();
    const changes = old ? diff(old, { year, title }, [['title', 'Naziv'], ['year', 'Godina']]) : [];
    if (changes.length) {
      await db.batch([
        log(db, who, { type: 'album.edit', text: `${title}, ${year}`, obj: ['album', id], changes }, still('albums', id, old, ['year', 'title'])),
        db.prepare('UPDATE albums SET year = ?, title = ? WHERE id = ?').bind(year, title, id),
      ]);
    }
    return back(`msg=saved${keep}`);
  }
  return back('err=invalid');
};

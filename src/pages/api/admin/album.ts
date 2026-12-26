import type { APIRoute } from 'astro';
import { int, str } from '../../../lib/util';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  const back = (q: string) => redirect(`/dashboard/galerija?${q}`, 303);
  if (!db) return back('err=db');

  const fd = await request.formData();
  const action = str(fd, 'action', 10);
  const id = int(fd, 'id');
  const cur = int(fd, 'cur'); // album koji je trenutno otvoren u panelu ostaje otvoren
  const keep = cur != null ? `&album=${cur}` : '';

  if (action === 'delete' && id != null) {
    await db.batch([
      db.prepare('DELETE FROM photo_races WHERE photo_id IN (SELECT id FROM photos WHERE album_id = ?)').bind(id),
      db.prepare('DELETE FROM photos WHERE album_id = ?').bind(id),
      db.prepare('DELETE FROM albums WHERE id = ?').bind(id),
    ]);
    return back(`msg=deleted${keep}`);
  }

  const title = str(fd, 'title', 80);
  const year = int(fd, 'year');
  if (!title || year == null || year < 2000 || year > 2100) return back('err=invalid');

  if (action === 'add') {
    const r = await db.prepare('INSERT INTO albums (year, title) VALUES (?, ?)').bind(year, title).run();
    return back(`msg=saved&album=${r.meta.last_row_id}`);
  }
  if (action === 'save' && id != null) {
    await db.prepare('UPDATE albums SET year = ?, title = ? WHERE id = ?').bind(year, title, id).run();
    return back(`msg=saved${keep}`);
  }
  return back('err=invalid');
};

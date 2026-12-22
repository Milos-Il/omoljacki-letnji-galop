import type { APIRoute } from 'astro';
import { int, str } from '../../../lib/util';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  const back = (q: string) => redirect(`/dashboard/trka?${q}#kategorije`, 303);
  if (!db) return back('err=db');

  const fd = await request.formData();
  const action = str(fd, 'action', 10);
  const id = int(fd, 'id');

  if (action === 'delete' && id != null) {
    await db.prepare('DELETE FROM categories WHERE id = ?').bind(id).run();
    return back('msg=deleted');
  }

  const name = str(fd, 'name', 40);
  const from = int(fd, 'age_from');
  const to = int(fd, 'age_to');
  if (!name || from == null || to == null || from < 0 || to > 120 || from > to) return back('err=invalid');

  try {
    if (action === 'save' && id != null) {
      await db.prepare('UPDATE categories SET name = ?, age_from = ?, age_to = ? WHERE id = ?').bind(name, from, to, id).run();
      return back('msg=saved');
    }
    if (action === 'add') {
      await db.prepare('INSERT INTO categories (name, age_from, age_to) VALUES (?, ?, ?)').bind(name, from, to).run();
      return back('msg=saved');
    }
  } catch {
    return back('err=name'); // naziv kategorije mora biti jedinstven
  }
  return back('err=invalid');
};

import type { APIRoute } from 'astro';
import { CHANGED, diff, log, panel, still, type Act } from '../../../lib/activity';
import { int, str } from '../../../lib/util';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  const back = (q: string) => redirect(`/dashboard/trka?${q}#kategorije`, 303);
  if (!db) return back('err=db');

  const fd = await request.formData();
  const action = str(fd, 'action', 10);
  const id = int(fd, 'id');
  const who = panel(locals);
  const act = (type: Act['type'], c: any, oid: number | null): Act => ({ type, text: `${c.name} (${c.age_from}–${c.age_to} god.)`, category: c.name, obj: ['kategorija', oid] });

  if (action === 'delete' && id != null) {
    const old: any = await db.prepare('SELECT * FROM categories WHERE id = ?').bind(id).first();
    if (old) await db.batch([db.prepare('DELETE FROM categories WHERE id = ?').bind(id), log(db, who, act('cat.delete', old, id), CHANGED)]);
    return back('msg=deleted');
  }

  const name = str(fd, 'name', 40);
  const from = int(fd, 'age_from');
  const to = int(fd, 'age_to');
  if (!name || from == null || to == null || from < 0 || to > 120 || from > to) return back('err=invalid');

  const now = { name, age_from: from, age_to: to };
  try {
    if (action === 'save' && id != null) {
      const old: any = await db.prepare('SELECT * FROM categories WHERE id = ?').bind(id).first();
      const changes = old ? diff(old, now, [['name', 'Naziv'], ['age_from', 'Godine od'], ['age_to', 'Godine do']]) : [];
      if (changes.length) {
        await db.batch([
          log(db, who, { ...act('cat.edit', now, id), changes }, still('categories', id, old, ['name', 'age_from', 'age_to'])),
          db.prepare('UPDATE categories SET name = ?, age_from = ?, age_to = ? WHERE id = ?').bind(name, from, to, id),
        ]);
      }
      return back('msg=saved');
    }
    if (action === 'add') {
      await db.batch([db.prepare('INSERT INTO categories (name, age_from, age_to) VALUES (?, ?, ?)').bind(name, from, to), log(db, who, act('cat.add', now, null), CHANGED)]);
      return back('msg=saved');
    }
  } catch (e) {
    if (!/UNIQUE/i.test(String(e))) throw e;
    return back('err=name'); // naziv kategorije mora biti jedinstven
  }
  return back('err=invalid');
};

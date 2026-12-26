import type { APIRoute } from 'astro';
import { str } from '../../../lib/util';

const KEYS: Record<string, number> = { intro: 600, who: 400, start: 80, terrain: 120, age: 80, alt: 200 };

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  const back = (q: string) => redirect(`/dashboard/trka?${q}#opisi`, 303);
  if (!db) return back('err=db');
  const fd = await request.formData();
  const slug = str(fd, 'slug', 60);
  const d = await db.prepare('SELECT slug FROM distances WHERE slug = ?').bind(slug).first();
  if (!d) return back('err=invalid');

  const reset = fd.get('reset') !== null;
  const stmts = Object.entries(KEYS).map(([k, max]) => {
    const key = `race_${slug}_${k}`;
    const v = reset ? '' : str(fd, k, max);
    return v
      ? db.prepare('INSERT INTO content (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind(key, v)
      : db.prepare('DELETE FROM content WHERE key = ?').bind(key);
  });
  await db.batch(stmts);
  return back('msg=saved');
};

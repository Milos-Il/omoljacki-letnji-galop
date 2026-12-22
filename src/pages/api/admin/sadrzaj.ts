import type { APIRoute } from 'astro';
import { FIELDS, PAGES } from '../../../data/fields';
import { str } from '../../../lib/util';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  const fd = await request.formData();
  const page = str(fd, 'page', 30);
  if (!db || !(page in PAGES)) return redirect('/dashboard/sadrzaj/pocetna?err=invalid', 303);
  const back = (q: string) => redirect(`/dashboard/sadrzaj/${page}?${q}`, 303);

  const fields = FIELDS.filter((f) => f.page === page && f.type !== 'image');

  // "Vrati početni tekst" za jedno polje
  const reset = str(fd, 'reset', 60);
  if (reset) {
    if (!fields.some((f) => f.key === reset)) return back('err=invalid');
    await db.prepare('DELETE FROM content WHERE key = ?').bind(reset).run();
    return back('msg=saved');
  }

  const stmts = fields.map((f) => {
    const raw = fd.get(f.key);
    const v = typeof raw === 'string' ? raw.replace(/\r\n/g, '\n').trim().slice(0, f.type === 'text' ? 300 : 2000) : '';
    // Prazno ili isto kao početni tekst = koristi se početni tekst.
    return !v || v === f.def
      ? db.prepare('DELETE FROM content WHERE key = ?').bind(f.key)
      : db.prepare('INSERT INTO content (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind(f.key, v);
  });
  if (stmts.length) await db.batch(stmts);
  return back('msg=saved');
};

import type { APIRoute } from 'astro';
import { FIELDS, PAGES } from '../../../data/fields';
import { int, safeHref, str } from '../../../lib/util';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  const fd = await request.formData();
  const page = str(fd, 'page', 30);
  if (!db || !(page in PAGES)) return redirect('/dashboard/sadrzaj/pocetna?err=invalid', 303);
  const back = (q: string) => redirect(`/dashboard/sadrzaj/${page}?${q}`, 303);

  const all = FIELDS.filter((f) => f.page === page && f.type !== 'image');
  const fields = all.filter((f) => f.type !== 'list');
  const lists = all.filter((f) => f.type === 'list');

  // "Vrati početni tekst" za jedno polje
  const reset = str(fd, 'reset', 60);
  if (reset) {
    if (!all.some((f) => f.key === reset)) return back('err=invalid');
    await db.prepare('DELETE FROM content WHERE key = ?').bind(reset).run();
    return back('msg=saved');
  }

  // Prekidač: '__t' stiže uz svaki prikazan prekidač, pa se isključen razlikuje od onog kog nema u obrascu.
  const toggles = fields.filter((f) => f.type === 'toggle' && fd.get(`${f.key}__t`) !== null);
  const stmts = fields.filter((f) => f.type !== 'toggle' || toggles.includes(f)).map((f) => {
    if (f.type === 'toggle') fd.set(f.key, fd.get(f.key) === null ? '0' : '1');
    const raw = fd.get(f.key);
    let v = typeof raw === 'string' ? raw.replace(/\r\n/g, '\n').trim().slice(0, f.type === 'text' ? 300 : 2000) : '';
    if (f.type === 'icon' && !/^[a-z0-9-]{1,60}$/.test(v)) v = '';
    // Prazno ili isto kao početni tekst = koristi se početni tekst (osim polja gde prazno znači „ne prikazuj“).
    return (!v && !(f.blank && f.def)) || v === f.def
      ? db.prepare('DELETE FROM content WHERE key = ?').bind(f.key)
      : db.prepare('INSERT INTO content (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind(f.key, v);
  });

  // Liste: svaka se čuva kao JSON niz stavki. Stavka bez prvog polja se odbacuje.
  for (const f of lists) {
    const n = int(fd, `${f.key}__n`);
    if (n == null) continue;
    const cols = f.items!;
    const out: Record<string, string>[] = [];
    for (let i = 0; i < Math.min(n, 60); i++) {
      const row: Record<string, string> = {};
      for (const col of cols) {
        const raw = fd.get(`${f.key}__${i}__${col.k}`);
        if (col.type === 'image') {
          row[col.k] = typeof raw === 'string' && /^sp_[a-f0-9]{16}$/.test(raw) ? raw : '';
          continue;
        }
        if (col.type === 'icon') {
          const name = typeof raw === 'string' ? raw.trim().replace(/^ti-/, '') : '';
          row[col.k] = /^[a-z0-9-]{1,60}$/.test(name) ? name : '';
          continue;
        }
        row[col.k] = typeof raw === 'string' ? raw.replace(/\r\n/g, '\n').trim().slice(0, col.type === 'textarea' ? 600 : 200) : '';
      }
      for (const col of cols.filter((x) => x.type === 'link')) {
        const href = safeHref(row[col.k]);
        if (row[cols[0].k] && !href && (row[col.k] || col.req)) return back('err=link');
        row[col.k] = href;
      }
      if (row[cols[0].k]) out.push(row);
    }
    const json = JSON.stringify(out);
    // Početna lista u istom obliku kao snimljena (isti redosled polja), da se vraćena početna lista prepozna.
    const def = JSON.stringify(f.defList!.map((r) => Object.fromEntries(cols.map((col) => [col.k, (r[col.k] ?? '').trim()]))));
    stmts.push(
      json === def
        ? db.prepare('DELETE FROM content WHERE key = ?').bind(f.key)
        : db.prepare('INSERT INTO content (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind(f.key, json),
    );
  }
  if (stmts.length) await db.batch(stmts);
  return back('msg=saved');
};

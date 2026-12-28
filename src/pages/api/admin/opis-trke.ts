import type { APIRoute } from 'astro';
import { log, panel, type Change } from '../../../lib/activity';
import { str } from '../../../lib/util';

const KEYS: Record<string, number> = { intro: 600, who: 400, start: 80, terrain: 120, age: 80, alt: 200 };
const LABELS: Record<string, string> = { intro: 'Uvodni tekst', who: 'Kome je namenjena', start: 'Start', terrain: 'Podloga', age: 'Uzrast', alt: 'Opis fotografije' };

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  const back = (q: string) => redirect(`/dashboard/trka?${q}#opisi`, 303);
  if (!db) return back('err=db');
  const fd = await request.formData();
  const slug = str(fd, 'slug', 60);
  const d = await db.prepare('SELECT id, name, slug FROM distances WHERE slug = ?').bind(slug).first();
  if (!d) return back('err=invalid');

  const reset = fd.get('reset') !== null;
  const keys = Object.keys(KEYS).map((k) => `race_${slug}_${k}`);
  const old = new Map<string, string>(((await db.prepare('SELECT key, value FROM content WHERE key IN (SELECT value FROM json_each(?))').bind(JSON.stringify(keys)).all()).results as any[]).map((r) => [r.key, r.value]));
  const changes: Change[] = [], stmts: any[] = [];
  let first = '';
  for (const [k, max] of Object.entries(KEYS)) {
    const key = `race_${slug}_${k}`, v = reset ? '' : str(fd, k, max), was = old.get(key) ?? '';
    if (v === was) continue;
    first ||= key;
    changes.push({ f: LABELS[k], from: was || 'Početni tekst', to: v || 'Početni tekst' });
    stmts.push(
      v
        ? db.prepare('INSERT INTO content (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind(key, v)
        : db.prepare('DELETE FROM content WHERE key = ?').bind(key),
    );
  }
  if (stmts.length) {
    await db.batch([
      log(db, panel(locals), { type: 'race.text', text: d.name, race: { id: d.id, name: d.name }, place: `Trka → Opisi trka → ${d.name}`, obj: ['opis', slug], changes }, { sql: '(SELECT value FROM content WHERE key = ?) IS ?', args: [first, old.get(first) ?? null] }),
      ...stmts,
    ]);
  }
  return back('msg=saved');
};

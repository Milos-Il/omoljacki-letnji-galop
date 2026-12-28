// Zapisi o izmenama sadržaja sajta: poredi staro i novo stanje polja i pravi po jedan događaj za svaku celinu (odeljak u Sadržaju).
import { fieldByKey, PAGES, type Field } from '../data/fields';
import { groupsFor } from '../data/groups';
import { log, type Act, type Change, type Who } from './activity';
import { norm } from './text';

type Row = Record<string, string>;
export const listDefault = (f: Field): string => JSON.stringify(f.defList!.map((r) => Object.fromEntries(f.items!.map((c) => [c.k, (r[c.k] ?? '').trim()]))));

/** „Sadržaj → O nama → Istorija“; sponzori su zaseban deo panela. */
export function placeOf(key: string): string {
  const f = fieldByKey.get(key);
  if (!f) return 'Sadržaj';
  const g = groupsFor(f.page).find((x) => x.fields.some((y) => y.key === key));
  return [...(f.page === 'sponzori' ? ['Sponzori'] : ['Sadržaj', PAGES[f.page]]), ...(g ? [g.title] : [])].join(' → ');
}

const rows = (s: string): Row[] => { try { const v = JSON.parse(s); return Array.isArray(v) ? v : []; } catch { return []; } };
type Item = { op: 'add' | 'del' | 'edit'; name: string; changes: Change[] };

/** Šta se promenilo u listi. Stavke nemaju stalnu oznaku, pa se uparuju po istom sadržaju, zatim po nazivu, zatim po ostalim poljima. */
export function listDiff(f: Field, a: string, b: string): { items: Item[]; moved: boolean } {
  const cols = f.items!, old = rows(a), now = rows(b), pair = new Map<number, number>(), left = new Set(old.keys());
  const same = (test: (o: Row, n: Row) => boolean) => now.forEach((n, i) => {
    if (pair.has(i)) return;
    const j = [...left].find((x) => test(old[x], n));
    if (j !== undefined) { pair.set(i, j); left.delete(j); }
  });
  const val = (r: Row, k: string) => (r[k] ?? '').trim();
  same((o, n) => cols.every((c) => val(o, c.k) === val(n, c.k)));
  same((o, n) => norm(val(o, cols[0].k)) === norm(val(n, cols[0].k)));
  same((o, n) => cols.slice(1).some((c) => val(o, c.k) !== '' && val(o, c.k) === val(n, c.k)));
  // Jednak broj preostalih: preimenovane stavke, redom. Inače su stvarno dodate ili uklonjene.
  if (left.size === now.length - pair.size) same(() => true);
  const items: Item[] = [];
  now.forEach((n, i) => {
    const j = pair.get(i), name = val(n, cols[0].k);
    if (j === undefined) { items.push({ op: 'add', name, changes: [] }); return; }
    const changes = cols.flatMap((c): Change[] => {
      const x = val(old[j], c.k), y = val(n, c.k);
      if (x === y) return [];
      return [c.type === 'image' ? { f: c.label, from: x ? 'Slika' : 'Bez slike', to: y ? (x ? 'Nova slika' : 'Slika') : 'Bez slike' } : { f: c.label, from: x, to: y }];
    });
    if (changes.length) items.push({ op: 'edit', name, changes });
  });
  left.forEach((j) => items.push({ op: 'del', name: val(old[j], cols[0].k), changes: [] }));
  const order = [...pair.entries()].sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  return { items, moved: order.some((x, i) => i > 0 && x < order[i - 1]) };
}

const show = (f: Field, v: string) => (f.type === 'toggle' ? (v === '1' ? 'Uključeno' : 'Isključeno') : v);

/**
 * Naredbe za istoriju kada se menjaju polja sadržaja. raw: vrednosti u bazi pre izmene, next: vrednosti koje se upisuju (null = početna).
 * Stoje ispred izmena u istom batch-u. Uslov je da prvo polje u bazi i dalje ima pročitanu staru vrednost.
 */
export function contentLogs(db: any, who: Who, raw: Map<string, string>, next: Map<string, string | null>): any[] {
  const def = (f: Field) => (f.type === 'list' ? listDefault(f) : f.def);
  const changed = [...next].flatMap(([key, v]) => {
    const f = fieldByKey.get(key)!, from = raw.get(key) ?? def(f), to = v ?? def(f);
    return from === to ? [] : [{ f, from, to }];
  });
  const byPlace = new Map<string, typeof changed>();
  for (const c of changed) { const p = placeOf(c.f.key); byPlace.set(p, [...(byPlace.get(p) ?? []), c]); }
  const when = (key: string) => ({ sql: '(SELECT value FROM content WHERE key = ?) IS ?', args: [key, raw.get(key) ?? null] });
  const out: any[] = [];

  for (const [place, list] of byPlace) {
    const sponsors = list.find((c) => c.f.key === 'home_sponsors');
    if (sponsors) {
      const d = listDiff(sponsors.f, sponsors.from, sponsors.to), base = { place, obj: ['polje', 'home_sponsors'] as [string, string] };
      for (const it of d.items) out.push(log(db, who, { ...base, type: ({ add: 'sponsor.add', del: 'sponsor.delete', edit: 'sponsor.edit' } as const)[it.op], text: it.name, changes: it.changes }, when('home_sponsors')));
      if (d.moved) out.push(log(db, who, { ...base, type: 'sponsor.order', changes: [{ f: 'Redosled', from: rows(sponsors.from).map((r) => r.name).join('\n'), to: rows(sponsors.to).map((r) => r.name).join('\n') }] }, when('home_sponsors')));
      continue;
    }
    const changes: Change[] = [];
    for (const { f, from, to } of list) {
      if (f.type !== 'list') { changes.push({ f: f.label, from: show(f, from), to: show(f, to) }); continue; }
      const d = listDiff(f, from, to);
      for (const it of d.items) {
        if (it.op === 'edit') changes.push(...it.changes.map((c) => ({ ...c, sub: `${f.label}: ${it.name}` })));
        else changes.push({ f: f.label, ...(it.op === 'add' ? { from: '', to: it.name } : { from: it.name, to: '' }) });
      }
      if (d.moved) { const k = f.items![0].k; changes.push({ f: `${f.label}: redosled`, from: rows(from).map((r) => r[k]).join('\n'), to: rows(to).map((r) => r[k]).join('\n') }); }
    }
    const kinds = new Set(list.map(({ f }) => (f.type === 'list' ? 'content.list' : f.type === 'toggle' || f.type === 'icon' ? 'content.show' : 'content.text')));
    const type: Act['type'] = list[0].f.page === 'sponzori' ? 'sponsor.section' : kinds.size === 1 ? ([...kinds][0] as Act['type']) : 'content.mixed';
    const key = list[0].f.key;
    out.push(log(db, who, { type, place, text: place.split(' → ').slice(1).join(' → ') || place, obj: ['polje', key], changes, n: list.length }, when(key)));
  }
  return out;
}

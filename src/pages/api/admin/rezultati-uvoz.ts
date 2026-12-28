import type { APIRoute } from 'astro';
import { log, panel } from '../../../lib/activity';
import { srPlural } from '../../../lib/util';
import { checkAll, same, type Raw, type Row } from '../../../lib/resultrows';
import { getRace, insertRows, listResults, touch } from '../../../lib/results';
import { norm } from '../../../lib/text';

const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
const KEYS = ['place', 'bib', 'name', 'category', 'cat_place', 'time', 'gender', 'status'] as const;

// Uvoz u nacrt. Telo: { race, mode: 'merge' | 'replace', dry, rows }. dry = samo prebroj šta bi se promenilo.
// JSON telo i kolačić SameSite=Strict: druga strana ne može da pošalje ovaj zahtev u ime korisnika.
export const POST: APIRoute = async ({ request, locals }) => {
  const db = (locals as any).runtime?.env?.DB;
  if (!db) return json({ error: 'Baza nije povezana.' }, 503);
  if (!(request.headers.get('Content-Type') ?? '').startsWith('application/json')) return json({ error: 'Neispravan zahtev.' }, 415);
  let b: any;
  try { b = await request.json(); } catch { return json({ error: 'Neispravan zahtev.' }, 400); }
  const race = await getRace(db, Number.isInteger(b?.race) ? b.race : null);
  if (!race) return json({ error: 'Ta trka više ne postoji. Vrati se i izaberi drugu.' }, 404);
  if (!Array.isArray(b.rows) || !b.rows.length || b.rows.length > 5000) return json({ error: 'Može od 1 do 5000 redova.' }, 400);

  const lines = checkAll(b.rows.map((raw: Raw, i: number) => ({ n: i + 1, raw: raw && typeof raw === 'object' ? (Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, typeof v === 'string' ? v.slice(0, 300) : ''])) as Raw) : {} })));
  if (lines.some((l) => l.errors.length || l.dup)) return json({ error: 'Neki redovi nisu ispravni. Vrati se na pregled i pokušaj ponovo.' }, 400);
  const incoming = lines.map((l) => l.row);

  const old = await listResults(db, race.id);
  const replace = b.mode === 'replace';
  const count = { existing: old.length, published: !!race.published_at, add: 0, update: 0, same: 0, keep: 0, remove: 0 };
  let final: Row[] = incoming;
  if (replace) {
    // Isti fajl uvezen ponovo ništa ne menja.
    if (old.length === incoming.length && incoming.every((r, i) => KEYS.every((k) => r[k] === old[i][k]))) count.same = old.length;
    else { count.add = incoming.length; count.remove = old.length; }
  } else {
    // Ponovni uvoz: isti takmičar se menja, ne dodaje se drugi put. Ostali iz nacrta ostaju.
    const byKey = new Map(old.map((r, i) => [same(r), i])), byName = new Map(old.filter((r) => r.secs != null).map((r) => [`${norm(r.name)}|${r.secs}`, old.indexOf(r)]));
    const next: Row[] = [...old], hit = new Set<number>();
    for (const r of incoming) {
      let i = byKey.get(same(r));
      if (i === undefined && r.secs != null) { const k = byName.get(`${norm(r.name)}|${r.secs}`); if (k !== undefined && (!r.bib || !old[k].bib)) i = k; }
      if (i === undefined || hit.has(i)) { next.push(r); count.add++; continue; }
      hit.add(i);
      const merged: Row = { ...r, bib: r.bib || old[i].bib, gender: r.gender || old[i].gender };
      if (KEYS.every((k) => merged[k] === old[i!][k])) count.same++;
      else { next[i] = merged; count.update++; }
    }
    count.keep = old.length - hit.size;
    final = next;
  }
  if (b.dry) return json(count);
  if (count.add || count.update || count.remove) {
    try {
      await db.batch([db.prepare('DELETE FROM results WHERE race_id = ? AND live = 0').bind(race.id), ...insertRows(db, race.id, final), touch(db, race.id),
        log(db, panel(locals), {
          type: 'res.import', text: `${race.name}, ${race.year} · ${incoming.length} ${srPlural(incoming.length, 'rezultat', 'rezultata', 'rezultata')}`, n: incoming.length, race: { id: null, name: race.name }, obj: ['rezultati', race.id],
          extra: { info: [['Način', replace ? 'Zamena celog nacrta' : 'Dopuna i ažuriranje'], ['Novih', count.add], ['Izmenjenih', count.update], ['Bez promene', count.same], ['Obrisanih', count.remove]] },
        })]);
    } catch (e) {
      console.error('Import failed', e);
      return json({ error: 'Upis nije uspeo, ništa nije promenjeno. Pokušaj ponovo.' }, 500);
    }
  }
  return json(count);
};

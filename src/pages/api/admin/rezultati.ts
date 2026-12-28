import type { APIRoute } from 'astro';
import { CHANGED, diff, log, panel, still, type Act } from '../../../lib/activity';
import { check } from '../../../lib/resultrows';
import { copyRows, getRace, searchKey, touch } from '../../../lib/results';
import { int, srPlural, str } from '../../../lib/util';

// Rezultati jedne trke: ručni unos i izmena, brisanje, objavljivanje. Sve izmene idu u nacrt (live = 0).
export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  if (!db) return redirect('/dashboard/rezultati?err=db', 303);
  const fd = await request.formData();
  const action = str(fd, 'action', 10);
  const race = await getRace(db, int(fd, 'race'));
  if (!race) return redirect('/dashboard/rezultati?err=invalid', 303);
  const back = (q: string) => redirect(`/dashboard/rezultati/${race.id}?${q}`, 303);
  const id = int(fd, 'id');
  const who = panel(locals), of = `${race.name}, ${race.year}`, many = (n: number) => `${n} ${srPlural(n, 'rezultat', 'rezultata', 'rezultata')}`;
  const act = (type: Act['type'], a: Partial<Act> = {}): Act => ({ type, text: of, race: { id: null, name: race.name }, obj: ['rezultati', race.id], ...a });

  if (action === 'publish') {
    if (!race.n) return back('err=nores');
    // Zamena već objavljenih rezultata traži izričitu potvrdu (polje replace iz prozora za potvrdu).
    if (race.published_at && str(fd, 'replace', 1) !== '1') return back('err=replace');
    if (race.published_at && !race.dirty) return back('msg=published'); // ponovljen zahtev, sve je već objavljeno
    await db.batch([
      ...copyRows(db, race.id, 0, 1),
      db.prepare("UPDATE result_races SET published_at = datetime('now'), dirty = 0 WHERE id = ? AND (published_at IS NULL OR dirty = 1)").bind(race.id),
      log(db, who, act('res.publish', { text: `${of} · ${many(race.n)}`, extra: { again: !!race.published_at } }), CHANGED),
    ]);
    return back('msg=published');
  }
  if (action === 'unpublish') {
    await db.batch([db.prepare('DELETE FROM results WHERE race_id = ? AND live = 1').bind(race.id), db.prepare('UPDATE result_races SET published_at = NULL, dirty = 0 WHERE id = ? AND published_at IS NOT NULL').bind(race.id), log(db, who, act('res.unpublish'), CHANGED)]);
    return back('msg=unpublished');
  }
  if (action === 'revert') {
    if (!race.published_at) return back('err=invalid');
    await db.batch([...copyRows(db, race.id, 1, 0), db.prepare('UPDATE result_races SET dirty = 0 WHERE id = ? AND dirty = 1').bind(race.id), log(db, who, act('res.revert'), CHANGED)]);
    return back('msg=reverted');
  }
  if (action === 'delete' && id != null) {
    const old: any = await db.prepare('SELECT name, place FROM results WHERE id = ? AND race_id = ? AND live = 0').bind(id, race.id).first();
    if (old) await db.batch([db.prepare('DELETE FROM results WHERE id = ? AND race_id = ? AND live = 0').bind(id, race.id), log(db, who, act('res.delete', { person: old.name }), CHANGED), touch(db, race.id)]);
    return back('msg=deleted');
  }
  if (action === 'bulk') {
    const ids = fd.getAll('ids').map(Number).filter(Number.isInteger).slice(0, 5000);
    if (!ids.length) return back('err=invalid');
    await db.batch([db.prepare('DELETE FROM results WHERE race_id = ? AND live = 0 AND id IN (SELECT value FROM json_each(?))').bind(race.id, JSON.stringify(ids)), log(db, who, act('res.delete', { n: 'changes' }), CHANGED), touch(db, race.id)]);
    return back('msg=deleted');
  }
  if (action !== 'add' && !(action === 'save' && id != null)) return back('err=invalid');

  const raw = Object.fromEntries(['place', 'bib', 'name', 'category', 'cat_place', 'time', 'gender', 'status'].map((k) => [k, str(fd, k, 130)]));
  const { row: r, errors } = check(raw);
  if (errors.length) return back(`err=${!raw.name ? 'rname' : /Vreme/.test(errors[0]) ? 'rtime' : /[Pp]lasman/.test(errors[0]) ? 'rplace' : 'invalid'}`);
  if (r.status && !raw.status && !raw.place) return back('err=rplace'); // ručno se DNF bira, ne pretpostavlja
  const vals = [r.place, r.bib, r.name, r.category, r.cat_place, r.time, r.secs, r.gender, r.status, searchKey(r)];
  const old: any = action === 'save' ? await db.prepare('SELECT * FROM results WHERE id = ? AND race_id = ? AND live = 0').bind(id, race.id).first() : null;
  if (action === 'save' && !old) return back('err=invalid');
  const none = (v: any) => (v == null || v === '' ? 'Nije uneto' : String(v));
  const changes = old ? diff(old, r, [['name', 'Ime i prezime', 'p'], ['place', 'Plasman', none], ['bib', 'Startni broj', none], ['category', 'Kategorija', none], ['cat_place', 'Plasman u kategoriji', none], ['time', 'Vreme', none], ['gender', 'Pol', (v) => (v === 'Z' ? 'Ž' : none(v))], ['status', 'Status', (v) => v || 'Završio trku']]) : [];
  if (old && !changes.length) return back('msg=saved');
  try {
    const q =
      action === 'add'
        ? db.prepare('INSERT INTO results (race_id, live, place, bib, name, category, cat_place, time, secs, gender, status, search) VALUES (?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(race.id, ...vals)
        : db.prepare('UPDATE results SET place = ?, bib = ?, name = ?, category = ?, cat_place = ?, time = ?, secs = ?, gender = ?, status = ?, search = ? WHERE id = ? AND race_id = ? AND live = 0').bind(...vals, id, race.id);
    const a = act(old ? 'res.edit' : 'res.add', { person: r.name, category: r.category || null, text: [of, r.status || (r.place && `${r.place}. mesto`), r.time].filter(Boolean).join(' · '), changes });
    await db.batch(old ? [log(db, who, a, still('results', id!, old, ['name', 'place', 'bib', 'time', 'status'])), q, touch(db, race.id)] : [q, log(db, who, a, CHANGED), touch(db, race.id)]);
  } catch (e) {
    if (/UNIQUE/i.test(String(e))) return back('err=rbib');
    throw e;
  }
  return back('msg=saved');
};

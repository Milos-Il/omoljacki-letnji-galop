import type { APIRoute } from 'astro';
import { fieldByKey, imageKeys, raceImageSlug, FIELDS } from '../../../data/fields';
import { CHANGED, log, panel, type Act } from '../../../lib/activity';
import { placeOf } from '../../../lib/contentlog';
import { SMALL, saveVersions } from '../../../lib/images';
import { str } from '../../../lib/util';

const MAX = 1_300_000; // bajtova; D1 ograničava red na 2 MB (base64 je ~33% veći)

function b64(buf: ArrayBuffer): string {
  const b = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  const fd = await request.formData();
  const action = str(fd, 'action', 10);
  const key = str(fd, 'key', 60);
  if (db && action === 'logo') {
    const file = fd.get('file');
    if (!(file instanceof File) || file.size === 0 || file.size > 400_000) return json({ ok: false, error: 'file' }, 400);
    const buf = await file.arrayBuffer();
    const h = new Uint8Array(buf, 0, 4);
    const jpeg = h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff;
    const png = h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4e && h[3] === 0x47;
    if (!jpeg && !png) return json({ ok: false, error: 'file' }, 400);
    const k = 'sp_' + [...crypto.getRandomValues(new Uint8Array(8))].map((x) => x.toString(16).padStart(2, '0')).join('');
    await db.prepare("INSERT INTO site_images (key, data, updated_at) VALUES (?, ?, datetime('now'))").bind(k, b64(buf)).run();
    await saveVersions(db);
    return json({ ok: true, key: k });
  }
  const slug = raceImageSlug(key);
  const race = db && slug ? await db.prepare('SELECT id, name FROM distances WHERE slug = ?').bind(slug).first() : null;
  if (!db || !(imageKeys.has(key) || race)) return action === 'upload' ? json({ ok: false }, 400) : redirect('/dashboard?err=invalid', 303);

  const f = fieldByKey.get(key);
  const act = (from: string, to: string): Act => ({
    ...(race ? { type: 'race.image', text: race.name, race, place: `Trka → Opisi trka → ${race.name}`, obj: ['opis', slug!] } : { type: 'content.image', place: placeOf(key), text: placeOf(key).split(' → ').slice(1).join(' → '), obj: ['polje', key] }),
    changes: [{ f: f?.label ?? 'Fotografija trke', from, to }],
  } as Act);

  if (action === 'upload') {
    const file = fd.get('file');
    if (!(file instanceof File) || file.size === 0 || file.size > MAX) return json({ ok: false, error: 'file' }, 400);
    const buf = await file.arrayBuffer();
    const h = new Uint8Array(buf, 0, 4);
    const jpeg = h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff;
    const png = h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4e && h[3] === 0x47;
    if (fieldByKey.get(key)?.png ? !png : !jpeg) return json({ ok: false, error: 'file' }, 400);
    // Mala verzija za telefone (pravi je pregledač u panelu). Bez nje se briše stara, da ne ostane pogrešna slika.
    const sf = fd.get('small');
    const sb = sf instanceof File && sf.size > 0 && sf.size <= 700_000 ? await sf.arrayBuffer() : null;
    const sh = sb && new Uint8Array(sb, 0, 3);
    const put = "INSERT INTO site_images (key, data, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET data = excluded.data, updated_at = datetime('now')";
    const had = await db.prepare('SELECT 1 FROM site_images WHERE key = ?').bind(key).first();
    await db.batch([
      db.prepare(`${put} WHERE data <> excluded.data`).bind(key, b64(buf)),
      log(db, panel(locals), act(had ? 'Prethodna slika' : 'Početna slika', 'Nova slika'), CHANGED),
      sh && sh[0] === 0xff && sh[1] === 0xd8 && sh[2] === 0xff
        ? db.prepare(put).bind(key + SMALL, b64(sb!))
        : db.prepare('DELETE FROM site_images WHERE key = ?').bind(key + SMALL),
    ]);
    await saveVersions(db);
    return json({ ok: true });
  }

  if (action === 'reset') {
    await db.batch([db.prepare('DELETE FROM site_images WHERE key IN (?, ?)').bind(key, key + SMALL), log(db, panel(locals), act('Izabrana slika', 'Početna slika'), CHANGED)]);
    await saveVersions(db);
    if (race) return redirect('/dashboard/trka?msg=saved#opisi', 303);
    const page = FIELDS.find((f) => f.key === key)!.page;
    return redirect(`/dashboard/sadrzaj/${page}?msg=saved`, 303);
  }
  return redirect('/dashboard?err=invalid', 303);
};

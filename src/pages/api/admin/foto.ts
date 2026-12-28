import type { APIRoute } from 'astro';
import { CHANGED, log, panel, type Act } from '../../../lib/activity';
import { int, str } from '../../../lib/util';

const MAX_FULL = 1_100_000; // bajtova (D1 ograničava red na 2 MB, a base64 je ~33% veći)
const MAX_THUMB = 120_000;

function b64(buf: ArrayBuffer): string {
  const b = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}
const isJpeg = (buf: ArrayBuffer) => {
  const b = new Uint8Array(buf, 0, 3);
  return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
};
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });

async function validRaces(db: any, fd: FormData): Promise<number[]> {
  const ids = fd.getAll('races').map((v) => Number(v)).filter((n) => Number.isInteger(n));
  if (!ids.length) return [];
  const rows = (await db.prepare('SELECT id FROM distances').all()).results as any[];
  const ok = new Set(rows.map((r) => r.id));
  return [...new Set(ids)].filter((n) => ok.has(n));
}

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  if (!db) return json({ ok: false, error: 'db' }, 500);

  const fd = await request.formData();
  const action = str(fd, 'action', 10);
  const id = int(fd, 'id');

  const who = panel(locals);
  const names = async (ids: number[]) => (ids.length ? ((await db.prepare('SELECT name FROM distances WHERE id IN (SELECT value FROM json_each(?)) ORDER BY sort, id').bind(JSON.stringify(ids)).all()).results as any[]).map((r) => r.name).join(', ') : '');
  // Album fotografije (ili prve označene) za zapis u istoriji
  const albumOf = (pid: number) => db.prepare('SELECT a.id, a.title, a.year FROM photos p JOIN albums a ON a.id = p.album_id WHERE p.id = ?').bind(pid).first();
  const about = (a: any): Pick<Act, 'text' | 'obj'> => ({ text: a ? `${a.title}, ${a.year}` : '', obj: a ? ['album', a.id] : undefined });

  if (action === 'upload') {
    const album = int(fd, 'album');
    const full = fd.get('full');
    const thumb = fd.get('thumb');
    if (album == null || !(full instanceof File) || !(thumb instanceof File)) return json({ ok: false, error: 'invalid' }, 400);
    const al = await db.prepare('SELECT id, title, year FROM albums WHERE id = ?').bind(album).first();
    if (!al) return json({ ok: false, error: 'invalid' }, 400);
    if (full.size > MAX_FULL || thumb.size > MAX_THUMB || full.size === 0 || thumb.size === 0) return json({ ok: false, error: 'file' }, 400);

    const fb = await full.arrayBuffer();
    const tb = await thumb.arrayBuffer();
    if (!isJpeg(fb) || !isJpeg(tb)) return json({ ok: false, error: 'file' }, 400);

    const w = Math.min(int(fd, 'w') ?? 0, 10000);
    const h = Math.min(int(fd, 'h') ?? 0, 10000);
    const races = await validRaces(db, fd);
    // Slike stižu jedna po jedna; ista oznaka grupe pravi jedan događaj sa brojem fotografija.
    const group = /^[a-z0-9]{8,32}$/.exec(str(fd, 'grupa', 32))?.[0];
    const [r] = await db.batch([
      db.prepare('INSERT INTO photos (album_id, thumb, full, w, h) VALUES (?, ?, ?, ?, ?)').bind(album, b64(tb), b64(fb), Math.max(w, 0), Math.max(h, 0)),
      log(db, who, { type: 'photo.add', ...about(al), uniq: group && `foto:${who.id}:${album}:${group}`, changes: races.length ? [{ f: 'Oznake trka', from: '', to: await names(races) }] : [] }, CHANGED, 'count'),
    ]);
    const pid = r.meta.last_row_id;
    if (races.length) {
      await db.batch(races.map((d) => db.prepare('INSERT OR IGNORE INTO photo_races (photo_id, distance_id) VALUES (?, ?)').bind(pid, d)));
    }
    return json({ ok: true, id: pid });
  }

  const albumBack = (q: string) => redirect(`/dashboard/galerija?album=${int(fd, 'album') ?? ''}&${q}`, 303);

  if (action === 'save' && id != null) {
    const races = await validRaces(db, fd);
    const was = ((await db.prepare('SELECT distance_id AS d FROM photo_races WHERE photo_id = ? ORDER BY 1').bind(id).all()).results as any[]).map((x) => x.d);
    const al = await albumOf(id);
    if (!al || [...races].sort((a, b) => a - b).join() === was.join()) return albumBack('msg=saved');
    await db.batch([
      log(db, who, { type: 'photo.tags', ...about(al), changes: [{ f: 'Oznake trka', from: (await names(was)) || 'Bez oznake', to: (await names(races)) || 'Bez oznake' }], extra: { photo: id } }, { sql: '(SELECT COUNT(*) FROM photo_races WHERE photo_id = ?) = ?', args: [id, was.length] }),
      db.prepare('DELETE FROM photo_races WHERE photo_id = ?').bind(id),
      ...races.map((d) => db.prepare('INSERT OR IGNORE INTO photo_races (photo_id, distance_id) VALUES (?, ?)').bind(id, d)),
    ]);
    return albumBack('msg=saved');
  }

  if (action === 'cover' && id != null) {
    const al = await albumOf(id);
    if (!al) return albumBack('err=invalid');
    await db.batch([db.prepare('UPDATE albums SET cover_id = ?1 WHERE id = ?2 AND cover_id IS NOT ?1').bind(id, al.id), log(db, who, { type: 'album.cover', ...about(al), extra: { photo: id } }, CHANGED)]);
    return albumBack('msg=saved');
  }

  // Grupne radnje: brisanje i oznake trka. ID-jevi idu kao JSON jer D1 prima najviše 100 vrednosti po upitu.
  if (action === 'bulk') {
    const ids = JSON.stringify(fd.getAll('ids').map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 2000));
    const op = str(fd, 'op', 10);
    const race = int(fd, 'race');
    if (ids === '[]') return albumBack('err=invalid');
    const al = about(await albumOf(JSON.parse(ids)[0]));
    const tag = async (on: boolean): Promise<Act> => { const nm = await names([race!]); return { type: 'photo.tags', ...al, n: 'changes', changes: [{ f: 'Oznake trka', from: on ? '' : nm, to: on ? nm : '' }] }; };
    if (op === 'delete') {
      await db.batch([
        db.prepare('DELETE FROM photo_races WHERE photo_id IN (SELECT value FROM json_each(?))').bind(ids),
        db.prepare('DELETE FROM photos WHERE id IN (SELECT value FROM json_each(?))').bind(ids),
        log(db, who, { type: 'photo.delete', ...al, n: 'changes' }, CHANGED),
      ]);
      return albumBack('msg=deleted');
    }
    if (op === 'tag' && race != null) {
      await db.batch([
        db.prepare('INSERT OR IGNORE INTO photo_races (photo_id, distance_id) SELECT p.id, d.id FROM photos p JOIN distances d ON d.id = ? WHERE p.id IN (SELECT value FROM json_each(?))').bind(race, ids),
        log(db, who, await tag(true), CHANGED),
      ]);
      return albumBack('msg=saved');
    }
    if (op === 'untag' && race != null) {
      await db.batch([db.prepare('DELETE FROM photo_races WHERE distance_id = ? AND photo_id IN (SELECT value FROM json_each(?))').bind(race, ids), log(db, who, await tag(false), CHANGED)]);
      return albumBack('msg=saved');
    }
    return albumBack('err=invalid');
  }

  if (action === 'delete' && id != null) {
    const al = await albumOf(id);
    await db.batch([
      db.prepare('DELETE FROM photo_races WHERE photo_id = ?').bind(id),
      db.prepare('DELETE FROM photos WHERE id = ?').bind(id),
      log(db, who, { type: 'photo.delete', ...about(al) }, CHANGED),
    ]);
    return albumBack('msg=deleted');
  }

  return albumBack('err=invalid');
};

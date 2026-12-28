// Obaveštenja u zvoncetu: bitni događaji iz istorije aktivnosti (notify = 1) koje je izazvao neko drugi.
// Pročitanost je jedan broj po korisniku: poslednje viđeno obaveštenje. Zato je isto stanje na svim uređajima,
// a događaj koji stigne kasnije ima veći broj i ostaje nov.
import { hrefOf, TYPES, type ActType } from './activity';
import { toLocal } from './util';

export const NOTIFY_SCHEMA = [`CREATE TABLE IF NOT EXISTS notif_read (user_id INTEGER PRIMARY KEY, last_id INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL DEFAULT (datetime('now')))`];
const SHOWN = 20;

export type Notice = { id: number; icon: string; title: string; text: string; group: 'Danas' | 'Juče' | 'Ranije'; time: string; href: string | null };
/** v: oznaka stanja; dok je ista, provera ne vraća listu. top: najnovije obaveštenje, last: poslednje pročitano. */
export type Notices = { v: string; top: number; last: number; msgs: number; items: Notice[] };

const MINE = 'notify = 1 AND actor_id IS NOT ?';

/** Stanje za korisnika. Ako je oznaka ista kao poznata, vraća null bez čitanja liste. */
export async function getNotices(db: any, user: number, known = ''): Promise<Notices | null> {
  const s: any = await db
    .prepare(`SELECT COALESCE((SELECT id FROM activity WHERE ${MINE} ORDER BY id DESC LIMIT 1), 0) AS top, COALESCE((SELECT last_id FROM notif_read WHERE user_id = ?), 0) AS last, (SELECT COUNT(*) FROM messages WHERE is_read = 0) AS msgs`)
    .bind(user, user)
    .first();
  const v = `${s.top}.${s.last}.${s.msgs}`;
  if (v === known) return null;
  const rows = (
    await db
      .prepare(
        `SELECT id, at, day, type, title, person, text, obj_type, obj_id,
           CASE obj_type WHEN 'prijava' THEN EXISTS (SELECT 1 FROM registrations r WHERE r.id = a.obj_id) WHEN 'poruka' THEN EXISTS (SELECT 1 FROM messages m WHERE m.id = a.obj_id) ELSE 1 END AS there
         FROM activity a WHERE ${MINE} ORDER BY id DESC LIMIT ${SHOWN}`,
      )
      .bind(user)
      .all()
  ).results as any[];
  const now = Date.now(), day = (t: number) => toLocal(new Date(t).toISOString().slice(0, 19)).slice(0, 10);
  const today = day(now), yesterday = new Date(Date.parse(`${today}T12:00:00Z`) - 864e5).toISOString().slice(0, 10);
  const items = rows.map((r): Notice => {
    const min = Math.max(0, Math.floor((now - Date.parse(`${r.at.replace(' ', 'T')}Z`)) / 6e4)), hm = toLocal(r.at).slice(11), [, m, d] = r.day.split('-').map(Number);
    return {
      id: r.id, icon: TYPES[r.type as ActType]?.[2] ?? 'point', title: r.title, text: [r.person, r.text].filter(Boolean).join(' · '),
      group: r.day === today ? 'Danas' : r.day === yesterday ? 'Juče' : 'Ranije',
      time: r.day === today ? (min < 1 ? 'upravo sada' : min < 60 ? `pre ${min} min` : hm) : r.day === yesterday ? hm : `${d}.${m}. ${hm}`,
      href: r.there ? hrefOf(r.obj_type, r.obj_id) : null,
    };
  });
  return { v, top: s.top, last: s.last, msgs: s.msgs, items };
}

/** Označava pročitanim sve do obaveštenja koje je korisnik stvarno video. Nikad ne vraća unazad i ne ide preko postojećih. */
export const markRead = (db: any, user: number, upto: number) =>
  db
    .prepare(
      `INSERT INTO notif_read (user_id, last_id) SELECT ?1, MIN(?2, COALESCE((SELECT MAX(id) FROM activity), 0)) WHERE 1
       ON CONFLICT (user_id) DO UPDATE SET last_id = excluded.last_id, updated_at = datetime('now') WHERE excluded.last_id > notif_read.last_id`,
    )
    .bind(user, upto)
    .run();

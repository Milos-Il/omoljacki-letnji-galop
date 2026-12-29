// Istorija aktivnosti: svaka stvarna promena u panelu, na javnom sajtu i u sistemu.
// Zapis se dodaje u isti db.batch() sa promenom, pa prođu oba ili nijedno. Uslov (when) sprečava zapis kad se ništa nije promenilo.
// Imena takmičara su samo u kolonama person i search i u data.people / stavkama sa p: 1, da mogu da se uklone bez brisanja istorije.
import { norm } from './text';
import { toLocal } from './util';

export const ACTIVITY_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS activity (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, day TEXT NOT NULL, type TEXT NOT NULL, cat TEXT NOT NULL, title TEXT NOT NULL, person TEXT NOT NULL DEFAULT '', text TEXT NOT NULL DEFAULT '', actor_id INTEGER, actor TEXT NOT NULL DEFAULT '', source TEXT NOT NULL, obj_type TEXT, obj_id TEXT, race_id INTEGER, race TEXT, category TEXT, place TEXT, n INTEGER NOT NULL DEFAULT 1, notify INTEGER NOT NULL DEFAULT 0, data TEXT, search TEXT NOT NULL DEFAULT '', uniq TEXT UNIQUE)`,
  `CREATE INDEX IF NOT EXISTS idx_act_day ON activity (day, type)`,
  `CREATE INDEX IF NOT EXISTS idx_act_cat ON activity (cat, id)`,
  `CREATE INDEX IF NOT EXISTS idx_act_notify ON activity (id) WHERE notify = 1`,
];

export type Cat = 'prijave' | 'uplate' | 'trke' | 'sadrzaj' | 'sponzori' | 'galerija' | 'rezultati' | 'poruke' | 'sistem';
export const CATS: Record<Cat, string> = { prijave: 'Prijave takmičara', uplate: 'Uplate', trke: 'Trke', sadrzaj: 'Sadržaj', sponzori: 'Sponzori', galerija: 'Galerija', rezultati: 'Rezultati', poruke: 'Poruke', sistem: 'Korisnici i sistem' };
export type Source = 'sajt' | 'panel' | 'sistem';
export const SOURCES: Record<Source, string> = { sajt: 'Javni sajt', panel: 'Admin panel', sistem: 'Sistem' };

/** Vrsta: kategorija, naslov, ikonica i da li skreće pažnju u zvoncetu (onome ko je nije sam izazvao). */
export const TYPES = {
  'reg.new': ['prijave', 'Nova prijava', 'user-plus', 1],
  'reg.edit': ['prijave', 'Izmenjena prijava', 'user-edit'],
  'reg.status': ['prijave', 'Promenjen status prijave', 'circle-check'],
  'reg.bib': ['prijave', 'Promenjen startni broj', 'hash'],
  'reg.race': ['prijave', 'Promenjena trka takmičara', 'arrows-exchange'],
  'reg.delete': ['prijave', 'Obrisana prijava', 'user-minus'],
  'pay.on': ['uplate', 'Potvrđena uplata', 'cash', 1],
  'pay.off': ['uplate', 'Poništena uplata', 'cash-off', 1],
  'event.edit': ['trke', 'Izmenjeni podaci o izdanju', 'calendar-event'],
  'event.open': ['trke', 'Otvorene prijave', 'lock-open'],
  'event.close': ['trke', 'Zatvorene prijave', 'lock'],
  'race.add': ['trke', 'Dodata trka', 'run'],
  'race.edit': ['trke', 'Izmenjena trka', 'run'],
  'race.delete': ['trke', 'Obrisana trka', 'trash'],
  'race.text': ['trke', 'Izmenjen opis trke', 'pencil'],
  'race.image': ['trke', 'Izmenjena fotografija trke', 'photo'],
  'cat.add': ['trke', 'Dodata kategorija', 'category'],
  'cat.edit': ['trke', 'Izmenjena kategorija', 'category'],
  'cat.delete': ['trke', 'Obrisana kategorija', 'trash'],
  'route.save': ['trke', 'Izmenjena GPX staza', 'route'],
  'route.delete': ['trke', 'Obrisana GPX staza', 'route-off'],
  'content.text': ['sadrzaj', 'Izmenjen tekst', 'pencil'],
  'content.list': ['sadrzaj', 'Izmenjena lista', 'list-details'],
  'content.show': ['sadrzaj', 'Izmenjen prikaz', 'eye'],
  'content.mixed': ['sadrzaj', 'Izmenjen sadržaj', 'pencil'],
  'content.image': ['sadrzaj', 'Izmenjena fotografija', 'photo'],
  'sponsor.add': ['sponzori', 'Dodat sponzor', 'heart-handshake'],
  'sponsor.edit': ['sponzori', 'Izmenjen sponzor', 'heart-handshake'],
  'sponsor.delete': ['sponzori', 'Uklonjen sponzor', 'heart-off'],
  'sponsor.order': ['sponzori', 'Promenjen redosled sponzora', 'arrows-sort'],
  'sponsor.section': ['sponzori', 'Izmenjen odeljak sa sponzorima', 'pencil'],
  'album.add': ['galerija', 'Dodat album', 'folder-plus'],
  'album.edit': ['galerija', 'Izmenjen album', 'folder'],
  'album.delete': ['galerija', 'Obrisan album', 'folder-off'],
  'album.cover': ['galerija', 'Promenjena naslovna fotografija', 'photo-star'],
  'photo.add': ['galerija', 'Dodate fotografije', 'photo-plus'],
  'photo.delete': ['galerija', 'Obrisane fotografije', 'photo-off'],
  'photo.tags': ['galerija', 'Izmenjene oznake fotografija', 'tag'],
  'res.edition.add': ['rezultati', 'Dodato izdanje', 'folder-plus'],
  'res.edition.edit': ['rezultati', 'Izmenjeno izdanje', 'folder'],
  'res.edition.delete': ['rezultati', 'Obrisano izdanje', 'folder-off'],
  'res.race.add': ['rezultati', 'Dodata trka u rezultate', 'plus'],
  'res.race.edit': ['rezultati', 'Izmenjena trka u rezultatima', 'pencil'],
  'res.race.delete': ['rezultati', 'Obrisana trka iz rezultata', 'trash'],
  'res.import': ['rezultati', 'Uvezeni rezultati', 'file-import'],
  'res.add': ['rezultati', 'Dodat rezultat', 'plus'],
  'res.edit': ['rezultati', 'Izmenjen rezultat', 'pencil'],
  'res.delete': ['rezultati', 'Obrisani rezultati', 'trash'],
  'res.publish': ['rezultati', 'Objavljeni rezultati', 'trophy'],
  'res.unpublish': ['rezultati', 'Povučeni rezultati', 'eye-off'],
  'res.revert': ['rezultati', 'Odbačene izmene rezultata', 'arrow-back-up'],
  'msg.new': ['poruke', 'Nova poruka', 'message', 1],
  'msg.unread': ['poruke', 'Poruka vraćena u nove', 'mail'],
  'msg.delete': ['poruke', 'Obrisana poruka', 'mail-off'],
  'user.add': ['sistem', 'Dodat korisnik panela', 'user-shield', 1],
  'user.role': ['sistem', 'Promenjena uloga korisnika', 'user-cog', 1],
  'user.password': ['sistem', 'Promenjena lozinka', 'key', 1],
  'user.delete': ['sistem', 'Obrisan korisnik panela', 'user-x', 1],
  'auth.blocked': ['sistem', 'Blokirani pokušaji prijave na panel', 'shield-lock', 1],
  'sys.backup': ['sistem', 'Preuzeta rezervna kopija baze', 'database-export'],
  'sys.export': ['sistem', 'Izvezena lista prijava', 'download'],
  'sys.history': ['sistem', 'Izvezena istorija aktivnosti', 'download'],
  'sys.bibs': ['sistem', 'Automatski dodeljeni startni brojevi', 'hash'],
  'sys.init': ['sistem', 'Napravljen početni nalog', 'user-shield'],
} as const satisfies Record<string, readonly [Cat, string, string, 1?]>;
export type ActType = keyof typeof TYPES;

/** Izmenjeno polje. hid: beleži se samo da je promenjeno (telefon, godine). p: vrednost je lično ime. */
export type Change = { f: string; from?: string; to?: string; hid?: 1; p?: 1; sub?: string };
export type Who = { id: number | null; name: string; source: Source };
export type Act = {
  type: ActType;
  person?: string; // ime takmičara ili pošiljaoca
  text?: string; // kratak opis bez ličnih podataka
  obj?: [type: string, id: string | number | null]; // null = red koji je upravo upisan (last_insert_rowid)
  race?: { id: number | null; name: string } | null;
  category?: string | null;
  place?: string; // npr. „Sadržaj → O nama → Istorija“
  n?: number | 'changes';
  changes?: Change[];
  people?: string[]; // obuhvaćeni takmičari kod grupnih radnji
  extra?: Record<string, unknown>;
  uniq?: string; // ista oznaka = isti događaj
};
export type When = { sql: string; args?: unknown[] };

export const panel = (locals: App.Locals): Who => ({ id: locals.admin?.id ?? null, name: locals.admin?.username ?? '', source: 'panel' });
export const SITE: Who = { id: null, name: '', source: 'sajt' };
export const SYSTEM: Who = { id: null, name: '', source: 'sistem' };

/** Zapis samo ako je prethodna naredba u istom batch-u stvarno promenila neki red. */
export const CHANGED: When = { sql: 'changes() > 0' };
/** Zapis samo ako red još ima pročitane stare vrednosti (stoji ispred izmene; ponovljen istovremeni zahtev se tako ne beleži dvaput). */
export const still = (table: string, id: number, old: Record<string, unknown>, keys: string[]): When => ({
  sql: `EXISTS (SELECT 1 FROM ${table} WHERE id = ? AND ${keys.map((k) => `${k} IS ?`).join(' AND ')})`,
  args: [id, ...keys.map((k) => old[k] ?? null)],
});

const MAX_DATA = 60_000;
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}…` : s);

/** Naredba za upis jednog događaja. repeat: 'count' povećava broj postojećeg događaja sa istom oznakom, inače se ponavljanje preskače. */
export function log(db: any, who: Who, a: Act, when: When = { sql: '1' }, repeat: 'skip' | 'count' = 'skip') {
  const [cat, title, , notify = 0] = TYPES[a.type] as readonly [Cat, string, string, 1?];
  const now = new Date(), at = now.toISOString().replace('T', ' ').replace('Z', '');
  let changes = a.changes?.map((c) => ({ ...c, ...(c.from != null && { from: cut(c.from, 3000) }), ...(c.to != null && { to: cut(c.to, 3000) }) }));
  const make = () => JSON.stringify({ ...(changes?.length && { changes }), ...(a.people?.length && { people: a.people.slice(0, 500) }), ...a.extra });
  let data = make();
  if (data.length > MAX_DATA) { changes = changes!.map((c) => ({ ...c, ...(c.from != null && { from: cut(c.from, 200) }), ...(c.to != null && { to: cut(c.to, 200) }) })).slice(0, 80); data = make(); }
  const search = cut(norm([title, a.person, a.text, a.place, a.race?.name, a.category, who.name, ...(a.people ?? []).slice(0, 500), ...(changes ?? []).flatMap((c) => (c.hid ? [c.f] : [c.f, cut(c.from ?? '', 200), cut(c.to ?? '', 200)]))].filter(Boolean).join(' ')), 12_000);
  const fresh = a.obj && a.obj[1] === null;
  return db
    .prepare(
      `INSERT INTO activity (at, day, type, cat, title, person, text, actor_id, actor, source, obj_type, obj_id, race_id, race, category, place, n, notify, data, search, uniq)
       SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ${fresh ? 'CAST(last_insert_rowid() AS TEXT)' : '?'}, ?, ?, ?, ?, ${a.n === 'changes' ? 'changes()' : '?'}, ?, ?, ?, ? WHERE ${when.sql}
       ON CONFLICT (uniq) DO ${repeat === 'count' ? 'UPDATE SET n = n + 1' : 'NOTHING'}`,
    )
    .bind(
      at, toLocal(at).slice(0, 10), a.type, cat, title, a.person ?? '', a.text ?? '', who.id, who.name, who.source, a.obj?.[0] ?? null,
      ...(fresh ? [] : [a.obj ? String(a.obj[1]) : null]), a.race?.id ?? null, a.race?.name ?? null, a.category ?? null, a.place ?? null,
      ...(a.n === 'changes' ? [] : [a.n ?? 1]), notify, data === '{}' ? null : data, search, a.uniq ?? null, ...(when.args ?? []),
    );
}

/** Razlike dva reda po opisanim poljima: [kolona, naziv, prikaz vrednosti]. */
export function diff(old: Record<string, any>, now: Record<string, any>, spec: [key: string, label: string, show?: ((v: any) => string) | 'hid' | 'p'][]): Change[] {
  return spec.flatMap(([k, f, show]): Change[] => {
    if ((old[k] ?? null) === (now[k] ?? null)) return [];
    if (show === 'hid') return [{ f, hid: 1 }];
    const v = (x: any) => (typeof show === 'function' ? show(x ?? null) : String(x ?? ''));
    return [{ f, from: v(old[k]), to: v(now[k]), ...(show === 'p' && { p: 1 as const }) }];
  });
}

/** Strana na kojoj je povezani objekat, ili null kad ga nema. */
export function hrefOf(type: string | null, id: string | null): string | null {
  switch (type) {
    case 'prijava': return `/dashboard/prijava/${id}`;
    case 'prijave': return '/dashboard';
    case 'poruka': return `/dashboard/poruke#p${id}`;
    case 'korisnik': case 'korisnici': return '/dashboard/korisnici';
    default: return null;
  }
}

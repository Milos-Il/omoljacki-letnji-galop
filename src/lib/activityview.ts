// Čitanje istorije aktivnosti za stranu Aktivnosti, karticu na Pregledu prijava i izvoz. Filteri, brojanje i strane su u bazi.
import { fieldByKey } from '../data/fields';
import { CATS, hrefOf, SOURCES, type Cat, type Change, type Source } from './activity';
import { norm } from './text';
import { toLocal } from './util';

export const PER = 25;
export const TABS = { sve: 'Sve aktivnosti', prijave: 'Prijave takmičara', uplate: 'Uplate', sadrzaj: 'Izmene sadržaja' } as const;
export type Tab = keyof typeof TABS;
export const PERIODS: Record<string, string> = { danas: 'Danas', juce: 'Juče', '7': 'Poslednjih 7 dana', '30': 'Poslednjih 30 dana', raz: 'Prilagođeni period' };

export type Row = {
  id: number; at: string; day: string; type: string; cat: Cat; title: string; person: string; text: string; actor_id: number | null; actor: string; source: Source;
  obj_type: string | null; obj_id: string | null; race: string | null; category: string | null; place: string | null; n: number; data: string | null;
};
export type Filters = { tab: Tab; q: string; tip: string; p: string; od: string; do: string; ko: string; izvor: string; trka: string; kat: string; red: 'novo' | 'staro' };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const today = () => toLocal(new Date().toISOString().slice(0, 19)).slice(0, 10);
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const realDay = (s: string) => (DAY.test(s) && !isNaN(Date.parse(`${s}T12:00:00Z`)) && new Date(`${s}T12:00:00Z`).toISOString().slice(0, 10) === s ? s : '');

/** Filteri iz adrese; nepoznate vrednosti se zanemaruju. */
export function readFilters(qs: URLSearchParams): Filters {
  const g = (k: string, max = 60) => (qs.get(k) ?? '').trim().slice(0, max);
  const tab = (g('tab') in TABS ? g('tab') : 'sve') as Tab;
  let p = g('p') in PERIODS ? g('p') : '', od = realDay(g('od', 10)), to_ = realDay(g('do', 10));
  if (od && to_ && od > to_) [od, to_] = [to_, od];
  if (p !== 'raz') od = to_ = '';
  return {
    tab, q: g('q'), tip: tab === 'sve' && g('tip') in CATS ? g('tip') : '', p, od, do: to_, ko: /^\d{1,9}$/.test(g('ko')) ? g('ko') : '',
    izvor: g('izvor') in SOURCES ? g('izvor') : '', trka: /^\d{1,9}$/.test(g('trka')) ? g('trka') : '', kat: g('kat', 40), red: g('red') === 'staro' ? 'staro' : 'novo',
  };
}
/** Prvi i poslednji dan izabranog perioda (prazno = bez granice). */
export function range(f: Filters): [string, string] {
  const t = today();
  return f.p === 'danas' ? [t, t] : f.p === 'juce' ? [addDays(t, -1), addDays(t, -1)] : f.p === '7' ? [addDays(t, -6), t] : f.p === '30' ? [addDays(t, -29), t] : [f.od, f.do];
}

async function where(db: any, f: Filters): Promise<[string, unknown[]]> {
  const w: string[] = [], a: unknown[] = [], add = (sql: string, ...v: unknown[]) => { w.push(sql); a.push(...v); };
  if (f.tab === 'prijave') add("a.cat = 'prijave' AND a.type = 'reg.new'");
  else if (f.tab === 'uplate') add("a.cat = 'uplate'");
  else if (f.tab === 'sadrzaj') add("a.cat IN ('sadrzaj', 'sponzori')");
  else if (f.tip) add('a.cat = ?', f.tip);
  const [from, to] = range(f);
  if (from) add('a.day >= ?', from);
  if (to) add('a.day <= ?', to);
  if (f.ko) add('a.actor_id = ?', Number(f.ko));
  if (f.izvor) add('a.source = ?', f.izvor);
  if (f.trka) {
    // Rezultati nemaju vezu sa tekućom trkom, pa se tamo poredi naziv.
    const d: any = await db.prepare('SELECT name FROM distances WHERE id = ?').bind(Number(f.trka)).first();
    add('(a.race_id = ? OR (a.race_id IS NULL AND a.race = ?))', Number(f.trka), d?.name ?? '');
  }
  if (f.kat) add('a.category = ?', f.kat);
  for (const word of norm(f.q).split(' ').filter(Boolean).slice(0, 6)) add('instr(a.search, ?) > 0', word);
  return [w.length ? `WHERE ${w.join(' AND ')}` : '', a];
}

const COLS = 'a.id, a.at, a.day, a.type, a.cat, a.title, a.person, a.text, a.actor_id, a.actor, a.source, a.obj_type, a.obj_id, a.race, a.category, a.place, a.n';
/** Uz nove prijave ide i trenutno stanje prijave, da se vidi šta se posle promenilo. */
const NOW = ', a.data, r.id AS now_id, r.first_name || \' \' || r.last_name AS now_name, r.bib AS now_bib, d.bib_pad AS now_pad, r.distance_name AS now_race, r.category AS now_category, r.status AS now_status, r.paid_at AS now_paid';
const JOIN = " LEFT JOIN registrations r ON a.obj_type = 'prijava' AND r.id = CAST(a.obj_id AS INTEGER) LEFT JOIN distances d ON d.id = r.distance_id";
export type RegRow = Row & { now_id: number | null; now_name: string; now_bib: number | null; now_pad: number; now_race: string; now_category: string | null; now_status: string; now_paid: string | null };

const select = (f: Filters) => (f.tab === 'prijave' ? `SELECT ${COLS}${NOW} FROM activity a${JOIN}` : `SELECT ${COLS} FROM activity a`);
const order = (f: Filters) => `ORDER BY a.id ${f.red === 'staro' ? 'ASC' : 'DESC'}`;

export async function listActivity(db: any, f: Filters, want = 1) {
  const [w, args] = await where(db, f);
  const total: number = (await db.prepare(`SELECT COUNT(*) AS n FROM activity a ${w}`).bind(...args).first()).n;
  const pages = Math.max(1, Math.ceil(total / PER)), page = Math.min(pages, Math.max(1, Number.isInteger(want) ? want : 1));
  const rows: Row[] = total ? (await db.prepare(`${select(f)} ${w} ${order(f)} LIMIT ${PER} OFFSET ?`).bind(...args, (page - 1) * PER).all()).results : [];
  return { rows, total, page, pages };
}
export async function exportActivity(db: any, f: Filters, max: number): Promise<Row[]> {
  const [w, args] = await where(db, f);
  return (await db.prepare(`${select(f)} ${w} ${order(f)} LIMIT ?`).bind(...args, max).all()).results;
}

/** Izbor u filterima: korisnici panela (i obrisani, iz istorije), trke i kategorije. */
export async function filterOptions(db: any) {
  const [u, gone, r, c] = await db.batch([
    db.prepare('SELECT id, username FROM admin_users ORDER BY username'),
    db.prepare("SELECT CAST(obj_id AS INTEGER) AS id, text AS username FROM activity WHERE cat = 'sistem' AND type = 'user.delete' ORDER BY id"),
    db.prepare('SELECT id, name FROM distances ORDER BY sort, id'),
    db.prepare('SELECT name FROM categories ORDER BY age_from'),
  ]);
  const users = [...u.results, ...gone.results.map((x: any) => ({ id: x.id, username: `${x.username} (obrisan)` }))] as { id: number; username: string }[];
  return { users, races: r.results as { id: number; name: string }[], cats: c.results.map((x: any) => x.name) as string[] };
}

export const actorOf = (r: Pick<Row, 'actor' | 'source' | 'person'>) => r.actor || (r.source === 'sajt' ? r.person || 'Posetilac' : 'Sistem');
export const SOURCE_ICON: Record<Source, string> = { sajt: 'world', panel: 'device-desktop', sistem: 'settings-automation' };
/** Kratka oznaka i boja kategorije u tabeli. */
export const TAG: Record<Cat, string> = { prijave: 'Prijava', uplate: 'Uplata', trke: 'Trka', sadrzaj: 'Sadržaj', sponzori: 'Sponzor', galerija: 'Galerija', rezultati: 'Rezultati', poruke: 'Poruka', sistem: 'Sistem' };

export type Data = { changes?: Change[]; people?: string[]; info?: [string, string | number][]; note?: string; bib?: string | null };
export const dataOf = (r: { data: string | null }): Data => { try { return JSON.parse(r.data ?? '{}'); } catch { return {}; } };

/** Povezani objekat: adresa i natpis dugmeta, gone kad više ne postoji, null kad događaj nema svoju stranu. */
export async function linkOf(db: any, type: string | null, id: string | null): Promise<{ href: string; label: string } | 'gone' | null> {
  const has = async (table: string, col = 'id') => !!(await db.prepare(`SELECT 1 FROM ${table} WHERE ${col} = ?`).bind(col === 'id' ? Number(id) : id).first());
  const to = (ok: boolean, href: string, label: string) => (ok ? { href, label } : ('gone' as const));
  switch (type) {
    case 'prijava': return to(await has('registrations'), hrefOf(type, id)!, 'Otvori prijavu');
    case 'prijave': return { href: '/dashboard', label: 'Otvori prijave' };
    case 'poruka': return to(await has('messages'), hrefOf(type, id)!, 'Otvori poruku');
    case 'korisnik': return to(await has('admin_users'), '/dashboard/korisnici', 'Otvori korisnike');
    case 'korisnici': return { href: '/dashboard/korisnici', label: 'Otvori korisnike' };
    case 'trka': return { href: '/dashboard/trka#osnovno', label: 'Otvori podatke o trci' };
    case 'distanca': return to(await has('distances'), '/dashboard/trka#distance', 'Otvori trke');
    case 'kategorija': return to(await has('categories'), '/dashboard/trka#kategorije', 'Otvori kategorije');
    case 'opis': return to(await has('distances', 'slug'), '/dashboard/trka#opisi', 'Otvori opise trka');
    case 'staza': return to(await has('distances', 'slug'), '/dashboard/trka#staza', 'Otvori staze');
    case 'polje': { const f = fieldByKey.get(id ?? ''); return to(!!f, `/dashboard/sadrzaj/${f?.page}?polje=${id}`, f?.page === 'sponzori' ? 'Otvori sponzore' : 'Otvori sadržaj'); }
    case 'album': return to(await has('albums'), `/dashboard/galerija?album=${id}`, 'Otvori album');
    case 'rezultati': return to(await has('result_races'), `/dashboard/rezultati/${id}`, 'Otvori rezultate');
    case 'izdanje': return to(await has('result_editions'), '/dashboard/rezultati', 'Otvori izdanja');
    default: return null;
  }
}
export const getActivityRow = (db: any, id: number): Promise<RegRow | null> => db.prepare(`SELECT ${COLS}${NOW} FROM activity a${JOIN} WHERE a.id = ?`).bind(id).first();

/** Šta je na prijavi sada drugačije nego u trenutku prijave. */
export function sinceThen(r: RegRow, bib: string | null, show: (n: number | null, pad: number) => string): string[] {
  if (r.now_id == null) return [];
  const now = show(r.now_bib, r.now_pad);
  return [r.now_name !== r.person && r.now_name, r.now_race !== r.race && r.now_race, now !== (bib ?? '') && (now ? `#${now}` : 'bez broja'), (r.now_category ?? '') !== (r.category ?? '') && (r.now_category ?? 'bez kategorije')].filter(Boolean) as string[];
}
/** SQLite vreme -> '28.12.2026. 14:08:05' po beogradskom vremenu */
export const exact = (at: string) => { const [d, t] = toLocal(at).split(' '), [y, m, x] = d.split('-'); return `${x}.${m}.${y}. ${t}:${at.slice(17, 19)}`; };

/** Poslednje aktivnosti za karticu na Pregledu prijava. */
export const latest = async (db: any, n = 5): Promise<Row[]> =>
  (await db.prepare(`SELECT ${COLS}, a.data FROM activity a WHERE a.type NOT IN ('sys.export', 'sys.history', 'sys.backup') ORDER BY a.id DESC LIMIT ?`).bind(n).all()).results;

export type DayStats = { from: string; to: string; start: string; days: Record<string, [reg: number, other: number]> };
/** Broj aktivnosti po danima za grafikon. Dani se zbrajaju u bazi; `start` je prvi zabeležen dan, pre njega podataka nema. */
export async function dayStats(db: any, qs: URLSearchParams): Promise<DayStats> {
  const t = today(), clip = (d: string) => (d > t ? t : d);
  let to = t, from = addDays(t, qs.get('p') === '30' ? -29 : -6);
  if (qs.get('p') === 'raz') {
    const a = realDay(qs.get('od') ?? ''), b = realDay(qs.get('do') ?? '');
    if (a || b) { from = clip(a || b); to = clip(b || t); if (from > to) [from, to] = [to, from]; }
    if (from < addDays(to, -1095)) from = addDays(to, -1095);
  }
  const [s, r] = await db.batch([
    db.prepare('SELECT MIN(day) AS d FROM activity'),
    db.prepare("SELECT day, SUM(type = 'reg.new') AS reg, COUNT(*) AS n FROM activity WHERE day BETWEEN ? AND ? GROUP BY day").bind(from, to),
  ]);
  return { from, to, start: s.results[0]?.d ?? t, days: Object.fromEntries(r.results.map((x: any) => [x.day, [x.reg, x.n - x.reg]])) };
}
/** Kartice: šta se desilo danas. Uplate se broje po takmičaru, ostalo po događaju. */
export async function todayStats(db: any): Promise<{ all: number; reg: number; paid: number; site: number }> {
  const r = await db.prepare(`SELECT COUNT(*) AS "all", COALESCE(SUM(type = 'reg.new'), 0) AS reg, COALESCE(SUM(CASE WHEN type = 'pay.on' THEN n END), 0) AS paid,
    COALESCE(SUM(cat IN ('sadrzaj', 'sponzori', 'trke', 'galerija', 'rezultati')), 0) AS site FROM activity WHERE day = ?`).bind(today()).first();
  return r;
}

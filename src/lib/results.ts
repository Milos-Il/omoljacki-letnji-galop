// Rezultati po izdanjima. Namerno nemaju vezu sa tekućom trkom (distances, categories, registrations):
// izmena ili brisanje trke u delu „Trka“ ne sme da dirne arhivu.
//
// Svaki rezultat postoji u najviše dve verzije: live = 0 je radna (nacrt, menja se u panelu),
// live = 1 je objavljena. Objavljivanje kopira radnu u objavljenu, pa sajt nikad ne čita nacrt.
export const RESULTS_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS result_editions (id INTEGER PRIMARY KEY AUTOINCREMENT, year INTEGER NOT NULL UNIQUE, name TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
  // names = 0: na sajtu se ne prikazuju imena (dečija trka). dirty = 1: nacrt se razlikuje od objavljenog.
  `CREATE TABLE IF NOT EXISTS result_races (id INTEGER PRIMARY KEY AUTOINCREMENT, edition_id INTEGER NOT NULL, name TEXT NOT NULL COLLATE NOCASE, sort INTEGER NOT NULL DEFAULT 0, source_url TEXT NOT NULL DEFAULT '', names INTEGER NOT NULL DEFAULT 1, published_at TEXT, dirty INTEGER NOT NULL DEFAULT 0, UNIQUE (edition_id, name))`,
  // status: '' = završio, inače DNF, DNS ili DSQ (bez plasmana). Vreme se čuva tačno kako je uneto, secs služi za proveru i poređenje.
  `CREATE TABLE IF NOT EXISTS results (id INTEGER PRIMARY KEY AUTOINCREMENT, race_id INTEGER NOT NULL, live INTEGER NOT NULL DEFAULT 0, place INTEGER, bib TEXT NOT NULL DEFAULT '', name TEXT NOT NULL, category TEXT NOT NULL DEFAULT '', cat_place INTEGER, time TEXT NOT NULL DEFAULT '', secs INTEGER, gender TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT '', search TEXT NOT NULL DEFAULT '')`,
  `CREATE INDEX IF NOT EXISTS idx_results_race ON results (race_id, live, place)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_results_bib ON results (race_id, live, bib) WHERE bib <> ''`,
];

export type RaceRow = { id: number; edition_id: number; name: string; sort: number; source_url: string; names: number; published_at: string | null; dirty: number; n: number };
export type Edition = { id: number; year: number; name: string; races: RaceRow[] };

/** Sva izdanja sa trkama, za panel (najnovija prva). n je broj rezultata u radnoj verziji. */
export async function listEditions(db: any): Promise<Edition[]> {
  const [ed, ra] = await db.batch([
    db.prepare('SELECT id, year, name FROM result_editions ORDER BY year DESC'),
    db.prepare('SELECT r.*, (SELECT COUNT(*) FROM results x WHERE x.race_id = r.id AND x.live = 0) AS n FROM result_races r ORDER BY r.sort, r.id'),
  ]);
  return ed.results.map((e: any) => ({ ...e, races: ra.results.filter((r: any) => r.edition_id === e.id) }));
}

/** Stanje objave za oznaku u panelu. */
export function raceState(r: RaceRow): { label: string; icon: string; cls: string } {
  if (r.published_at) return r.dirty ? { label: 'Objavljeno, ima izmena', icon: 'pencil-exclamation', cls: 'st-prijavljen' } : { label: 'Objavljeno', icon: 'world', cls: 'st-spreman' };
  return r.n ? { label: 'Nacrt', icon: 'file-text', cls: 'st-prijavljen' } : { label: 'Nije uvezeno', icon: 'cloud-off', cls: '' };
}

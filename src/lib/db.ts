import { races as defaultRaces, site } from '../data/site';
import type { Race } from '../data/site';
import { ACTIVITY_SCHEMA, CHANGED, log, SYSTEM } from './activity';
import { hashPassword } from './auth';
import { VERSIONS, saveVersions } from './images';
import { NOTIFY_SCHEMA } from './notify';
import { RESULTS_SCHEMA } from './results';
import { rsd } from './util';

export type State = {
  eventName: string;
  raceDate: string | null; // 'YYYY-MM-DDTHH:MM' (lokalno vreme trke) ili null = "Uskoro"
  registrationOpen: boolean;
  races: Race[]; // trke prikazane na sajtu
  allRaces: Race[]; // i sakrivene (stara adresa trke, oznake u galeriji)
  count: number;
  live: boolean; // true kada se podaci čitaju iz baze
};

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS event (id INTEGER PRIMARY KEY CHECK (id = 1), name TEXT NOT NULL, race_date TEXT, registration_open INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS distances (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, label TEXT NOT NULL DEFAULT '', distance TEXT NOT NULL DEFAULT '', cutoff TEXT NOT NULL DEFAULT '', fee INTEGER, sort INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS categories (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE, age_from INTEGER NOT NULL, age_to INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS registrations (id INTEGER PRIMARY KEY AUTOINCREMENT, first_name TEXT NOT NULL, last_name TEXT NOT NULL, distance_id INTEGER NOT NULL, distance_name TEXT NOT NULL, age INTEGER NOT NULL, gender TEXT NOT NULL, phone TEXT NOT NULL, category TEXT, consent INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'prijavljen', created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS admin_users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE COLLATE NOCASE, password_hash TEXT NOT NULL, ver INTEGER NOT NULL DEFAULT 1, must_change INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
  `CREATE TABLE IF NOT EXISTS content (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS site_images (key TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT (datetime('now')))`,
  `CREATE TABLE IF NOT EXISTS routes (distance_id INTEGER PRIMARY KEY, gpx TEXT NOT NULL, points INTEGER NOT NULL DEFAULT 0, km REAL NOT NULL, gain REAL, loss REAL, lo REAL, hi REAL, updated_at TEXT NOT NULL DEFAULT (datetime('now')))`,
  `CREATE TABLE IF NOT EXISTS albums (id INTEGER PRIMARY KEY AUTOINCREMENT, year INTEGER NOT NULL, title TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
  `CREATE TABLE IF NOT EXISTS photos (id INTEGER PRIMARY KEY AUTOINCREMENT, album_id INTEGER NOT NULL, thumb TEXT NOT NULL, full TEXT NOT NULL, w INTEGER NOT NULL DEFAULT 0, h INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
  `CREATE TABLE IF NOT EXISTS photo_races (photo_id INTEGER NOT NULL, distance_id INTEGER NOT NULL, PRIMARY KEY (photo_id, distance_id))`,
  // Neuspešne prijave na panel (ip i ime su heširani, redovi se brišu posle 15 minuta)
  `CREATE TABLE IF NOT EXISTS login_attempts (ip TEXT NOT NULL, who TEXT NOT NULL, at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS idx_attempts_ip ON login_attempts (ip, who)`,
  // Broj slanja obrazaca po mreži (adresa je heširana, redovi se brišu posle 24 sata), vidi limit.ts
  `CREATE TABLE IF NOT EXISTS form_hits (form TEXT NOT NULL, ip TEXT NOT NULL, at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS idx_form_hits ON form_hits (form, ip, at)`,
  `CREATE INDEX IF NOT EXISTS idx_photos_album ON photos (album_id)`,
  `CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL, body TEXT NOT NULL, is_read INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
  ...RESULTS_SCHEMA,
  // Istorija aktivnosti, vidi activity.ts
  ...ACTIVITY_SCHEMA,
  // Poslednje pročitano obaveštenje po korisniku, vidi notify.ts
  ...NOTIFY_SCHEMA,
];

// Veličina majice i uplata. paid_at je prazno dok kotizacija nije plaćena; paid_amount pamti kotizaciju u trenutku uplate.
const LATER = [
  'ALTER TABLE registrations ADD COLUMN shirt TEXT',
  'ALTER TABLE registrations ADD COLUMN paid_at TEXT',
  'ALTER TABLE registrations ADD COLUMN paid_amount INTEGER',
  // Izabrana naslovna fotografija albuma (prazno = prva u albumu)
  'ALTER TABLE albums ADD COLUMN cover_id INTEGER',
  // Trka se može sakriti sa sajta (0) bez brisanja prijava i staze. Postojeće trke ostaju vidljive.
  'ALTER TABLE distances ADD COLUMN visible INTEGER NOT NULL DEFAULT 1',
  // Uloga korisnika panela: admin (sve) ili foto (samo Galerija). Postojeći nalozi ostaju administratori.
  "ALTER TABLE admin_users ADD COLUMN role TEXT NOT NULL DEFAULT 'admin'",
];

const DEFAULT_CATEGORIES: [string, number, number][] = [
  ['Do 12', 3, 12],
  ['13–17', 13, 17],
  ['18–29', 18, 29],
  ['30–39', 30, 39],
  ['40–49', 40, 49],
  ['50+', 50, 99],
];

let ready: Promise<void> | null = null;

/** Pravi tabele (ako ne postoje) i puni početne podatke samo pri prvom pokretanju. */
export function ensure(db: any, initialPassword?: string): Promise<void> {
  if (!ready) {
    ready = init(db, initialPassword).catch((e) => {
      ready = null;
      throw e;
    });
  }
  return ready;
}

async function init(db: any, initialPassword?: string) {
  await db.batch(SCHEMA.map((s) => db.prepare(s)));

  // Kolone dodate kasnije (startni brojevi, majica, uplata, naslovna, uloga) dodaju se samo ako ne postoje.
  for (const sql of ['ALTER TABLE distances ADD COLUMN bib_start INTEGER', 'ALTER TABLE registrations ADD COLUMN bib INTEGER', 'ALTER TABLE distances ADD COLUMN bib_pad INTEGER NOT NULL DEFAULT 0', ...LATER]) {
    try {
      await db.prepare(sql).run();
    } catch {
      /* kolona već postoji */
    }
  }
  await db
    .prepare('CREATE UNIQUE INDEX IF NOT EXISTS idx_reg_bib ON registrations (distance_id, bib) WHERE bib IS NOT NULL')
    .run();

  if (!(await db.prepare('SELECT 1 FROM content WHERE key = ?').bind(VERSIONS).first())) await saveVersions(db);

  // Tajni ključ za potpisivanje sesija (generiše se jednom).
  const rnd = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');
  await db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('session_secret', ?)").bind(rnd).run();

  // Prvi korisnik (admin) pravi se samo u praznoj bazi, sa lozinkom iz Cloudflare secret-a ADMIN_INITIAL_PASSWORD.
  // U kodu namerno nema podrazumevane lozinke, jer je repozitorijum javan. Pri prvoj prijavi mora da se promeni.
  const users = await db.prepare('SELECT COUNT(*) AS n FROM admin_users').first();
  if (!users || users.n === 0) {
    if (!initialPassword || initialPassword.length < 10) {
      console.warn('Nema korisnika panela: podesi secret ADMIN_INITIAL_PASSWORD (najmanje 10 znakova).');
    } else await db.batch([
      db.prepare("INSERT OR IGNORE INTO admin_users (username, password_hash, must_change) VALUES ('admin', ?, 1)").bind(await hashPassword(initialPassword)),
      log(db, SYSTEM, { type: 'sys.init', text: 'admin', obj: ['korisnik', null] }, CHANGED),
    ]);
  }

  const first = await db
    .prepare('INSERT OR IGNORE INTO event (id, name, race_date, registration_open) VALUES (1, ?, NULL, 0)')
    .bind(`${site.name} ${site.year}`)
    .run();
  if (first?.meta?.changes === 1) {
    await db.batch([
      ...defaultRaces.map((r, i) =>
        db
          .prepare('INSERT OR IGNORE INTO distances (slug, name, label, distance, cutoff, fee, sort) VALUES (?, ?, ?, ?, ?, NULL, ?)')
          .bind(r.slug, r.big, r.label, r.distance, r.cutoff, i),
      ),
      ...DEFAULT_CATEGORIES.map(([n, a, b]) =>
        db.prepare('INSERT OR IGNORE INTO categories (name, age_from, age_to) VALUES (?, ?, ?)').bind(n, a, b),
      ),
    ]);
  }
}

function fallbackState(): State {
  return {
    eventName: `${site.name} ${site.year}`,
    raceDate: site.raceDate,
    registrationOpen: site.registrationOpen,
    races: defaultRaces,
    allRaces: defaultRaces,
    count: 0,
    live: false,
  };
}

export async function getState(db: any): Promise<State> {
  if (!db) return fallbackState();
  try {
    // Jedan odlazak do baze umesto tri
    const [e, ds, n] = await db.batch([
      db.prepare('SELECT name, race_date, registration_open FROM event WHERE id = 1'),
      db.prepare('SELECT * FROM distances ORDER BY sort, id'),
      db.prepare('SELECT COUNT(*) AS n FROM registrations'),
    ]);
    const ev = e.results[0], cnt = n.results[0];
    const allRaces: Race[] = (ds.results as any[]).map((d) => ({
      id: d.id,
      slug: d.slug,
      big: d.name,
      label: d.label,
      distance: d.distance,
      cutoff: d.cutoff,
      fee: d.fee == null ? null : d.fee === 0 ? 'Besplatno' : rsd(d.fee),
      amount: d.fee,
      visible: d.visible !== 0,
    }));
    const races = allRaces.filter((r) => r.visible);
    return {
      eventName: ev?.name ?? `${site.name} ${site.year}`,
      raceDate: ev?.race_date ?? null,
      registrationOpen: !!ev?.registration_open && races.length > 0,
      races,
      allRaces,
      count: cnt?.n ?? 0,
      live: true,
    };
  } catch (e) {
    console.error('getState failed', e);
    return fallbackState();
  }
}

export function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .replace(/đ/g, 'dj')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'trka'
  );
}

let secretCache: string | null = null;
export async function getSecret(db: any): Promise<string> {
  if (secretCache) return secretCache;
  const row = await db.prepare("SELECT value FROM settings WHERE key = 'session_secret'").first();
  secretCache = row?.value ?? '';
  return secretCache!;
}

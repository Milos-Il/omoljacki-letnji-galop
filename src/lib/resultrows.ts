// Pravila za jedan red rezultata. Isti kod radi u pregledaču (pregled pre uvoza) i na serveru (pre upisa).
import { norm } from './text';

export const FIELDS = {
  place: 'Plasman', bib: 'Startni broj', name: 'Ime i prezime', last: 'Prezime (ako je posebna kolona)', category: 'Kategorija',
  cat_place: 'Plasman u kategoriji', time: 'Zvanično vreme', gender: 'Pol', status: 'Status (DNF, DNS, DSQ)',
} as const;
export type Field = keyof typeof FIELDS;
export type Raw = Partial<Record<Field, string>>;
export type Row = { place: number | null; bib: string; name: string; category: string; cat_place: number | null; time: string; secs: number | null; gender: '' | 'M' | 'Z'; status: '' | 'DNF' | 'DNS' | 'DSQ' };
export type Checked = { row: Row; errors: string[]; warns: string[] };

// Nazivi kolona bez razmaka, tačaka i kvačica. „KAT.“ je kod SerbiaRun-a plasman u kategoriji, a „KATEGORIJA“ kategorija.
const NAMES: Record<Field, string[]> = {
  place: ['plasman', 'pl', 'plas', 'poredak', 'mesto', 'ukupno', 'ukupanplasman', 'place', 'rank', 'pos', 'pozicija', 'overall'],
  bib: ['br', 'broj', 'startnibroj', 'stbr', 'stbroj', 'startbr', 'bib', 'number', 'no'],
  name: ['ime', 'imeiprezime', 'imeprezime', 'prezimeiime', 'takmicar', 'trkac', 'ucesnik', 'name', 'fullname', 'runner'],
  last: ['prezime', 'lastname', 'surname'],
  category: ['kategorija', 'category', 'starosnakategorija'],
  cat_place: ['kat', 'plkat', 'plasmankat', 'plasmanukat', 'plasmanukategoriji', 'plasmankategorija', 'poredakukategoriji', 'katplasman', 'categoryplace', 'catplace'],
  time: ['vreme', 'zvanicnovreme', 'rezultat', 'time', 'finishtime', 'guntime'],
  gender: ['pol', 'gender', 'sex'],
  status: ['status'],
};
const key = (s: string) => norm(s).replace(/[^a-z0-9]/g, '');

/** Predlog polja za svaku kolonu; nepoznate (KONTROLNE, CILJ, SNIMAK…) ostaju preskočene. */
export function guess(header: string[]): (Field | '')[] {
  const used = new Set<Field>();
  return header.map((h) => {
    const f = (Object.keys(NAMES) as Field[]).find((k) => !used.has(k) && NAMES[k].includes(key(h)));
    if (f) used.add(f);
    return f ?? '';
  });
}
/** Red sa nazivima kolona: među prvih 15 onaj sa najviše prepoznatih (bar dva). -1 ako ga nema. */
export function headerRow(rows: string[][]): number {
  let best = -1, max = 1;
  rows.slice(0, 15).forEach((r, i) => {
    const n = guess(r).filter(Boolean).length;
    if (n > max) { max = n; best = i; }
  });
  return best;
}

const one = (s: string | undefined) => (s ?? '').replace(/[\s\u00a0]+/g, ' ').trim();
const none = (s: string) => /^[-–—/.]*$/.test(s);
const statusOf = (s: string): Row['status'] => {
  const k = key(s);
  if (/^(dnf|nijezavrsi|odustao|odustala)/.test(k)) return 'DNF';
  if (/^(dns|nijestartova)/.test(k)) return 'DNS';
  if (/^(dsq|dq$|disk|diskvalif)/.test(k)) return 'DSQ';
  return '';
};
/** Pol iz kolone „Pol“ ili iz početka naziva kategorije: „Muška - 40 plus“, „Ž30“, „F40“, „Dečaci“, „Devojčice“. */
export function genderOf(s: string): Row['gender'] {
  const k = norm(s);
  if (/^(musk|male|men|boys|deca[ck]|momc|m(?![a-z]))/.test(k)) return 'M';
  if (/^(zensk|zene|female|women|girls|devojc|[zfw](?![a-z]))/.test(k)) return 'Z';
  return '';
}
/** '0:18:05', '18:05', '1:03:39.5' -> sekunde. */
export function seconds(t: string): number | null {
  const m = /^(?:(\d{1,3}):)?(\d{1,3}):([0-5]\d)(?:[.,](\d{1,3}))?$/.exec(t);
  if (!m || (m[1] !== undefined && Number(m[2]) > 59)) return null;
  return Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) + (m[4] ? Number(`0.${m[4]}`) : 0);
}

export function check(raw: Raw): Checked {
  const errors: string[] = [], warns: string[] = [];
  const g = (k: Field) => one(raw[k]);
  const name = one(`${g('name')} ${g('last')}`);
  const bibRaw = g('bib').replace(/^#/, '').replace(/\.0$/, '');
  const bib = none(bibRaw) ? '' : bibRaw;
  let time = none(g('time')) ? '' : g('time');
  let status = statusOf(g('status')) || statusOf(g('time')) || statusOf(g('place'));
  if (statusOf(time)) time = '';

  if (!name) errors.push('Nema imena.');
  else if (name.length > 120) errors.push('Ime je predugačko.');
  if (bib.length > 12) errors.push('Startni broj je predugačak.');
  const secs = time ? seconds(time) : null;
  if (time && secs == null) errors.push(`Vreme „${time.slice(0, 20)}“ nije ispravno. Treba oblik 0:18:05.`);
  else if (secs != null && secs >= 36000) warns.push('Vreme je duže od 10 sati, proveri ga.');
  else if (time && /^\d{1,3}:\d\d$/.test(time)) warns.push('Vreme ima samo dva dela, čita se kao minuti i sekunde.');

  const pr = none(g('place')) || statusOf(g('place')) ? '' : g('place');
  let place = /^\d{1,6}(\.0?)?$/.test(pr) ? parseInt(pr, 10) : null;
  const cr = none(g('cat_place')) || statusOf(g('cat_place')) ? '' : g('cat_place');
  let catPlace = /^\d{1,6}(\D|$)/.test(cr) ? parseInt(cr, 10) : null; // i „1 1st in category“ kopirano sa sajta
  if (!status) {
    if (pr && !place) errors.push(`Plasman „${pr.slice(0, 20)}“ nije ceo broj.`);
    else if (!pr && time) errors.push('Ima vreme, a nema plasman.');
    else if (!pr) { status = 'DNF'; warns.push('Nema plasman ni vreme, upisuje se kao DNF.'); }
    else if (!time) warns.push('Nema vreme.');
    if (cr && !catPlace) errors.push(`Plasman u kategoriji „${cr.slice(0, 20)}“ nije ceo broj.`);
  }
  if (status) place = catPlace = null;

  let category = none(g('category')) ? '' : g('category').slice(0, 60);
  if (/^muski ?-? ?apsolutna$/.test(norm(category))) category = 'Muška - apsolutna';
  const gender = genderOf(g('gender')) || genderOf(category);
  if (g('gender') && !none(g('gender')) && !genderOf(g('gender'))) warns.push(`Pol „${g('gender').slice(0, 20)}“ nije prepoznat.`);
  return { row: { place, bib, name, category, cat_place: catPlace, time, secs, gender, status }, errors, warns };
}

/** Isti takmičar: po startnom broju, a bez njega po imenu i vremenu. */
export const same = (r: Pick<Row, 'bib' | 'name' | 'secs'>): string => (r.bib ? `b:${r.bib.toLowerCase()}` : `n:${norm(r.name)}|${r.secs ?? ''}`);

export type Line = Checked & { n: number; dup: boolean };
/** Provera celog fajla. n je redni broj reda u fajlu. Ponovljen takmičar se preskače, prvi ostaje. */
export function checkAll(raws: { n: number; raw: Raw }[]): Line[] {
  const seen = new Map<string, number>(), names = new Map<string, number>(), places = new Map<number, number>();
  const out: Line[] = raws.map(({ n, raw }) => ({ n, dup: false, ...check(raw) }));
  let last: Row | null = null;
  for (const l of out) {
    if (l.errors.length) continue;
    const k = same(l.row), nm = `${norm(l.row.name)}|${l.row.secs ?? ''}`;
    const first = seen.get(k) ?? (l.row.secs != null ? names.get(nm) : undefined);
    if (first !== undefined) { l.dup = true; l.warns.push(`Duplikat reda ${first}, preskače se.`); continue; }
    seen.set(k, l.n); names.set(nm, l.n);
    if (l.row.place != null) {
      const p = places.get(l.row.place);
      if (p !== undefined) l.warns.push(`Isti plasman kao u redu ${p}.`);
      else places.set(l.row.place, l.n);
      if (last && last.secs != null && l.row.secs != null && l.row.place > last.place! && l.row.secs < last.secs) l.warns.push('Vreme je bolje nego kod prethodnog plasmana.');
      last = l.row;
    }
  }
  return out;
}

// Globalna pretraga panela: spisak svega što prijavljeni korisnik sme da nađe. Pravi se iz stvarnog stanja pri svakom otvaranju
// pretrage, pa je sačuvana izmena odmah dostupna. Upoređivanje radi pregledač; ono što korisnik kuca nikad ne stiže na server.
// Ne ulaze: prijave, poruke, korisnička imena, imena iz rezultata, lozinke, iznosi i podaci o plaćanju.
import { defaultDetail, raceDetails } from '../data/content';
import { PAGES, type Field } from '../data/fields';
import { groupsFor } from '../data/groups';
import type { Role } from './roles';

/** g: 0 stranica, 1 sekcija ili polje, 2 tekst sa sajta. t: naziv ili tekst, p: putanja, k: vrsta, i: ikonica, h: adresa, w: dodatne reči (ne prikazuju se). */
export type Hit = { g: 0 | 1 | 2; t: string; p: string; k: string; i: string; h: string; w?: string };

const SEP = ' → ';
const BANK = new Set(['signup_pay_recipient', 'signup_pay_account', 'signup_pay_code', 'signup_pay_model', 'signup_pay_ref']); // vrednost se ne indeksira, samo naziv polja
const FIELD_ICON: Record<Field['type'], string> = { text: 'forms', textarea: 'align-left', image: 'photo', list: 'list-details', toggle: 'toggle-left', icon: 'icons' };

// Strane i odeljci koji nisu Sadržaj. Oznaka posle „polje“ je id elementa na toj strani (vidi reveal() u adminpretraga.js).
const page = (t: string, h: string, i: string, w = '', p = t): Hit => ({ g: 0, t, p, k: 'Stranica', i, h, w });
const part = (at: string, href: string, i: string, ...list: [id: string, title: string, words?: string][]): Hit[] =>
  list.map(([id, t, w]) => ({ g: 1, t, p: at + SEP + t, k: 'Sekcija', i, h: `${href}?polje=${id}`, w }));
const input = (at: string, href: string, ...list: [id: string, title: string][]): Hit[] =>
  list.map(([id, t]) => ({ g: 1, t, p: at, k: 'Polje', i: 'forms', h: `${href}?polje=${id}` }));

const T = '/dashboard/trka', K = '/dashboard/korisnici';
const GALLERY = page('Galerija', '/dashboard/galerija', 'photo', 'albumi fotografije slike');
const ADMIN: Hit[] = [
  page('Pregled prijava', '/dashboard', 'home', 'početna takmičari trkači učesnici statistika izvoz excel majice kotizacije'),
  page('Trka', T, 'run', 'distance podešavanja'),
  GALLERY,
  page('Rezultati', '/dashboard/rezultati', 'trophy', 'izdanja plasman'),
  page('Uvoz rezultata', '/dashboard/rezultati/uvoz', 'file-import', 'excel csv', `Rezultati${SEP}Uvoz rezultata`),
  page('Startna lista', '/dashboard/startna-lista', 'printer', 'štampa', `Pregled prijava${SEP}Startna lista`),
  page('Poruke', '/dashboard/poruke', 'message', 'upiti kontakt'),
  page('Aktivnosti', '/dashboard/aktivnosti', 'history', 'istorija promena događaji grafikon'),
  page('Korisnici', K, 'user-cog', 'nalozi lozinka uloga pristup'),
  ...part('Trka', T, 'settings', ['osnovno', 'Osnovni podaci']),
  ...part('Trka', T, 'run', ['distance', 'Trke (distance)', 'kotizacija limit']),
  ...part('Trka', T, 'file-text', ['opisi', 'Opisi i fotografije trka']),
  ...part('Trka', T, 'map-pin', ['staza', 'Staza (GPX)', 'mapa ruta']),
  ...part('Trka', T, 'users', ['kategorije', 'Starosne kategorije', 'uzrast godine'], ['nova-kategorija', 'Dodaj kategoriju']),
  ...input(`Trka${SEP}Osnovni podaci`, T, ['ev-name', 'Naziv trke'], ['ev-date', 'Datum i vreme starta'], ['ev-open', 'Otvori prijave na sajtu']),
  ...part('Korisnici', K, 'users-group', ['korisnici', 'Postojeći korisnici']),
  ...part('Korisnici', K, 'user-plus', ['novi', 'Dodaj korisnika', 'novi nalog uloga']),
  ...part('Korisnici', K, 'database-export', ['rezerva', 'Rezervna kopija baze', 'backup preuzmi podatke']),
];
const RACE_FIELDS: [string, string][] = [['n', 'Naziv'], ['l', 'Opis'], ['d', 'Distanca'], ['c', 'Vremenski limit'], ['f', 'Kotizacija (RSD)'], ['b', 'Početni startni broj'], ['s', 'Redosled']];
const RACE_TEXTS: [id: string, key: string, label: string][] = [['i', 'intro', 'Uvod (ispod naslova)'], ['w', 'who', 'Za koga je trka'], ['s', 'start', 'Start'], ['t', 'terrain', 'Podloga'], ['a', 'age', 'Uzrast'], ['p', 'alt', 'Opis fotografije (za čitače ekrana)']];

const bare = (label: string) => label.replace(/\s*\([^)]*\)\s*$/, '');
const parse = (s: string): any[] | null => { try { const v = JSON.parse(s); return Array.isArray(v) ? v : null; } catch { return null; } };

function content(saved: Map<string, string>): Hit[] {
  const out: Hit[] = [];
  for (const [slug, name] of Object.entries(PAGES)) {
    const own = slug === 'sponzori', root = own ? name : `Sadržaj${SEP}${name}`, url = `/dashboard/sadrzaj/${slug}`;
    out.push({ g: 0, t: name, p: root, k: 'Stranica', i: own ? 'heart-handshake' : 'file-text', h: url });
    for (const grp of groupsFor(slug)) {
      const at = root + SEP + grp.title;
      out.push({ g: 1, t: grp.title, p: at, k: 'Sekcija', i: grp.icon, h: `${url}?polje=${grp.fields[0].key}&celina=1`, w: grp.sub });
      for (const f of grp.fields) {
        const h = `${url}?polje=${f.key}`, v = saved.get(f.key);
        out.push({ g: 1, t: f.label, p: at, k: 'Polje', i: FIELD_ICON[f.type], h });
        if ((f.type === 'text' || f.type === 'textarea') && !BANK.has(f.key)) {
          const text = v ?? f.def;
          if (text.trim()) out.push({ g: 2, t: text, p: at, k: bare(f.label), i: grp.icon, h });
        } else if (f.type === 'list') {
          ((v != null && parse(v)) || f.defList || []).forEach((row, n) => f.items!.forEach((c) => {
            const text = String(row?.[c.k] ?? '');
            if ((c.type === 'text' || c.type === 'textarea') && text.trim()) out.push({ g: 2, t: text, p: at, k: bare(f.label), i: grp.icon, h: `${h}&stavka=${n + 1}` });
          }));
        }
      }
    }
  }
  return out;
}

const albums = (rows: any[]): Hit[] => rows.map((a) => ({ g: 0, t: `${a.title} ${a.year}`, p: `Galerija${SEP}${a.title} ${a.year}`, k: 'Album', i: 'photo', h: `/dashboard/galerija?album=${a.id}#fotografije` }));

export async function searchIndex(db: any, role: Role): Promise<Hit[]> {
  const ALBUMS = db.prepare('SELECT id, title, year FROM albums ORDER BY year DESC, id DESC');
  // Fotograf: samo ono što ionako sme da otvori. Ostalo se za njega i ne čita iz baze.
  if (role !== 'admin') return [GALLERY, ...albums((await ALBUMS.all()).results)];

  const [c, d, cat, ev, al, res] = (await db.batch([
    db.prepare('SELECT key, value FROM content'),
    db.prepare('SELECT id, slug, name, label FROM distances ORDER BY sort, id'),
    db.prepare('SELECT id, name FROM categories ORDER BY age_from'),
    db.prepare('SELECT name FROM event WHERE id = 1'),
    ALBUMS,
    db.prepare('SELECT r.id, r.name, e.year FROM result_races r JOIN result_editions e ON e.id = r.edition_id ORDER BY e.year DESC, r.sort, r.id'),
  ])).map((x: any) => x.results as any[]);
  const saved = new Map<string, string>(c.map((r: any) => [r.key, r.value]));
  const out = [...ADMIN, ...content(saved)];

  if (ev[0]?.name) out.push({ g: 2, t: ev[0].name, p: `Trka${SEP}Osnovni podaci`, k: 'Naziv trke', i: 'run', h: `${T}?polje=ev-name` });
  for (const r of d) {
    const at = `Trka${SEP}Trke (distance)${SEP}${r.name}`, base: any = (raceDetails as any)[r.slug] ?? defaultDetail, op = `Trka${SEP}Opisi i fotografije trka${SEP}${r.name}`;
    out.push({ g: 1, t: r.name, p: at, k: 'Trka', i: 'run', h: `${T}?polje=d${r.id}-n` });
    if (r.label) out.push({ g: 2, t: r.label, p: at, k: 'Opis', i: 'run', h: `${T}?polje=d${r.id}-l` });
    for (const [id, label] of RACE_FIELDS) out.push({ g: 1, t: label, p: at, k: 'Polje', i: 'forms', h: `${T}?polje=d${r.id}-${id}` });
    for (const [id, key, label] of RACE_TEXTS) {
      const h = `${T}?polje=op-${r.id}-${id}`, text = saved.get(`race_${r.slug}_${key}`) || base[key] || '';
      out.push({ g: 1, t: label, p: op, k: 'Polje', i: 'forms', h });
      if (text) out.push({ g: 2, t: text, p: op, k: bare(label), i: 'file-text', h });
    }
  }
  for (const x of cat) out.push({ g: 1, t: x.name, p: `Trka${SEP}Starosne kategorije${SEP}${x.name}`, k: 'Kategorija', i: 'users', h: `${T}?polje=k${x.id}-n` });
  for (const x of res) out.push({ g: 0, t: `${x.name}, ${x.year}`, p: `Rezultati${SEP}${x.year}${SEP}${x.name}`, k: 'Trka u arhivi', i: 'trophy', h: `/dashboard/rezultati/${x.id}` });
  return [...out, ...albums(al)];
}

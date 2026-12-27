/** Čita tekstualno polje iz forme, skraćeno na max znakova. */
export function str(fd: FormData, key: string, max = 200): string {
  const v = fd.get(key);
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

export function int(fd: FormData, key: string): number | null {
  const v = str(fd, key, 12);
  if (!/^-?\d+$/.test(v)) return null;
  return Number(v);
}

/** 'YYYY-MM-DDTHH:MM' (vreme trke) -> '17. jul 2027.' */
export function formatRaceDate(iso: string | null): string {
  if (!iso) return 'Uskoro';
  const d = new Date(iso + ':00Z');
  if (isNaN(d.getTime())) return 'Uskoro';
  return d.toLocaleDateString('sr-Latn-RS', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
}

/** SQLite datetime (UTC) -> '22.12.2026.' */
export function formatDbDate(s: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s ?? '');
  return m ? `${m[3]}.${m[2]}.${m[1]}.` : '';
}

/** SQLite datetime (UTC) -> lokalno vreme trke: '2026-12-22 14:08' */
const LOCAL = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Belgrade', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
export function toLocal(s: string | null): string {
  const d = new Date(String(s ?? '').replace(' ', 'T') + 'Z');
  return isNaN(d.getTime()) ? '' : LOCAL.format(d);
}
/** SQLite datetime (UTC) -> '22.12.2026. 14:08' */
export function formatLocal(s: string | null): string {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}:\d{2})/.exec(toLocal(s));
  return m ? `${m[3]}.${m[2]}.${m[1]}. ${m[4]}` : '';
}
/** 42000 -> '42.000 RSD' */
export const rsd = (n: number) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.')} RSD`;
export const pct1 = (n: number, of: number) => `${(of ? (n / of) * 100 : 0).toFixed(1).replace('.0', '').replace('.', ',')}%`;

export const genderLabel = (g: string) => (g === 'M' ? 'M' : 'Ž');
export const statusLabel = (s: string) => (s === 'spreman' ? 'Spreman' : 'Prijavljen');

/** Dozvoljava samo povratak na stranice dashboarda. */
export function safeBack(v: string, fallback = '/dashboard'): string {
  return v.startsWith('/dashboard') && !v.startsWith('//') ? v : fallback;
}

/** Vreme trke iz panela ('YYYY-MM-DDTHH:MM' po srpskom vremenu) kao jedinstven trenutak u milisekundama. */
export function raceInstant(iso: string | null): number | null {
  const wall = Date.parse(`${iso}:00Z`);
  if (!iso || isNaN(wall)) return null;
  const off = (t: number) => Date.parse(`${LOCAL.format(new Date(t)).replace(' ', 'T')}:00Z`) - Math.floor(t / 6e4) * 6e4;
  return wall - off(wall - off(wall)); // dva koraka zbog letnjeg i zimskog računanja
}

/** Adresa sajta za Google i deljenje: uvek https, osim na lokalnom računaru. */
export const siteOrigin = (url: URL): string => (/^(localhost|127\.|\[::1\])/.test(url.hostname) ? url.origin : `https://${url.host}`);

/** Adresa iz panela: dozvoljene su strane sajta (/trke), #odeljak, http(s), mailto i tel. Sve ostalo (npr. javascript:) vraća prazno. */
export function safeHref(v: string): string {
  const s = v.trim();
  if (/[\s\\<>"]/.test(s)) return '';
  if (/^\/(?!\/)/.test(s) || /^#./.test(s) || /^(https?:\/\/[^/]|mailto:.|tel:.)/i.test(s)) return s;
  return /^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(s) ? `https://${s}` : '';
}

/** Escapuje tekst za set:html, a novi red pretvara u <br>. */
export function htmlText(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r?\n/g, '<br />');
}

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
/** Inicijali korisničkog imena: 'foto.marko' -> 'FM', 'admin' -> 'AD' */
export const userInitials = (u: string) =>
  (u.split(/[._-]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').padEnd(2, u[1] ?? '')).slice(0, 2).toUpperCase();

/** Startni broj sa vodećim nulama prema širini trke (npr. 7 -> '0007'). */
export const fmtBib = (bib: number | null | undefined, pad = 0): string =>
  bib == null ? '' : String(bib).padStart(Math.max(0, pad || 0), '0');

/** 1 fotografija, 2 fotografije, 5 fotografija, 21 fotografija, 22 fotografije */
export const countPhotos = (n: number): string => `${n} fotografij${n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'e' : 'a'}`;
/** Srpska množina: 1 rezultat, 2 rezultata, 5 rezultata; 21 rezultat, 11 rezultata. */
export const srPlural = (n: number, one: string, few: string, many: string): string =>
  n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many;

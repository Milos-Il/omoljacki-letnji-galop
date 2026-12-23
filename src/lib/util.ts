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

export const genderLabel = (g: string) => (g === 'M' ? 'M' : 'Ž');
export const statusLabel = (s: string) => (s === 'spreman' ? 'Spreman' : 'Prijavljen');

/** Dozvoljava samo povratak na stranice dashboarda. */
export function safeBack(v: string, fallback = '/dashboard'): string {
  return v.startsWith('/dashboard') && !v.startsWith('//') ? v : fallback;
}

/** Escapuje tekst za set:html, a novi red pretvara u <br>. */
export function htmlText(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r?\n/g, '<br />');
}

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
export const TEAM_COLORS: [string, string][] = [['#2F4F2B', '#fff'], ['#B8322A', '#fff'], ['#243C7A', '#fff'], ['#F2A413', '#111']];

/** Startni broj sa vodećim nulama prema širini trke (npr. 7 -> '0007'). */
export const fmtBib = (bib: number | null | undefined, pad = 0): string =>
  bib == null ? '' : String(bib).padStart(Math.max(0, pad || 0), '0');

import type { State } from './db';
import { raceInstant } from './util';

type Ev = { title: string; at: number; place: string; url: string };
const utc = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d+/g, '');

/** Podaci o trci za kalendar, ili null dok nema datuma i posle starta. Trajanje se ne upisuje jer nije poznato. */
export function raceEvent(state: State, place: string, origin: string): Ev | null {
  const at = raceInstant(state.raceDate);
  return at == null || at < Date.now() ? null : { title: state.eventName, at, place, url: `${origin}/` };
}

export function googleUrl(e: Ev): string {
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: `${utc(e.at)}/${utc(e.at)}`, details: e.url, location: e.place })}`;
}

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
/** Red duži od 75 bajtova mora da se prelomi (RFC 5545). */
const fold = (l: string) => {
  const enc = new TextEncoder();
  let out = '', n = 0;
  for (const ch of l) {
    const b = enc.encode(ch).length;
    if (n + b > 74) { out += '\r\n '; n = 1; }
    out += ch; n += b;
  }
  return out;
};
export function icsFile(e: Ev, host: string): string {
  // Isti UID za istu godinu: ako se datum promeni, ponovno dodavanje menja postojeći događaj umesto da napravi drugi.
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Omoljacki letnji galop//SR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:trka-${new Date(e.at).getUTCFullYear()}@${host}`, `DTSTAMP:${utc(Date.now())}`, `DTSTART:${utc(e.at)}`, `SEQUENCE:${Math.floor(Date.now() / 6e4) % 2 ** 31}`,
    `SUMMARY:${esc(e.title)}`, ...(e.place ? [`LOCATION:${esc(e.place)}`] : []), `URL:${e.url}`, 'END:VEVENT', 'END:VCALENDAR', ''].map(fold).join('\r\n');
}

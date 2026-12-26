import type { State } from './db';
import { formatRaceDate, raceInstant } from './util';

/** „5 km, 10 km i dečija trka“ – samo trke prikazane na sajtu. */
export function raceNames(state: State): string {
  const n = state.races.map((r) => (/\d/.test(r.big) ? r.big : (r.label || r.big).toLowerCase()));
  return n.length > 1 ? `${n.slice(0, -1).join(', ')} i ${n[n.length - 1]}` : (n[0] ?? 'uskoro');
}

export const fillSeo = (t: string, state: State): string =>
  t.replaceAll('{trke}', raceNames(state)).replaceAll('{datum}', state.raceDate ? formatRaceDate(state.raceDate).replace(/\.$/, '') : 'uskoro');

/** '2027-07-17T10:00' -> '2027-07-17T10:00:00+02:00' */
function withZone(iso: string): string {
  const off = Math.round((Date.parse(`${iso}:00Z`) - raceInstant(iso)!) / 6e4);
  return `${iso}:00${off < 0 ? '-' : '+'}${String(Math.abs(off) / 60 | 0).padStart(2, '0')}:${String(Math.abs(off) % 60).padStart(2, '0')}`;
}

type Ctx = { state: State; c: (k: string) => string; origin: string; image: string; description: string; org: string };

/**
 * Podaci o događaju za Google (schema.org). Vraća null dok nema datuma ili mesta, posle trke i kad nema prikazanih trka,
 * da se nikad ne objavi izmišljen podatak. Uz `slug` opisuje jednu trku.
 */
export function eventData({ state, c, origin, image, description, org }: Ctx, slug?: string) {
  const at = raceInstant(state.raceDate);
  const races = state.races.filter((r) => !slug || r.slug === slug);
  const place = c('site_location');
  if (at == null || at < Date.now() || !place || !races.length) return null;
  const offers = races
    .filter((r) => r.amount != null)
    .map((r) => ({
      '@type': 'Offer',
      name: r.label || r.big,
      price: r.amount,
      priceCurrency: 'RSD',
      url: `${origin}/trke/${r.slug}`,
      ...(state.registrationOpen && { availability: 'https://schema.org/InStock' }),
    }));
  return {
    '@context': 'https://schema.org',
    '@type': 'SportsEvent',
    name: slug ? `${races[0].label || races[0].big} – ${state.eventName}` : state.eventName,
    sport: 'Running',
    // Vreme starta u panelu važi za ceo događaj; pojedinačna trka zato ima samo datum.
    startDate: slug ? state.raceDate!.slice(0, 10) : withZone(state.raceDate!),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: place, address: { '@type': 'PostalAddress', addressLocality: place, addressCountry: 'RS' } },
    image: [image],
    description,
    url: slug ? `${origin}/trke/${slug}` : `${origin}/`,
    organizer: { '@type': 'Organization', name: org, url: `${origin}/` },
    ...(offers.length && { offers }),
  };
}

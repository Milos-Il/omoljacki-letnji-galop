import type { APIRoute } from 'astro';
import { icsFile, raceEvent } from '../lib/kalendar';
import { siteOrigin } from '../lib/util';

export const GET: APIRoute = ({ url, locals }) => {
  const e = raceEvent(locals.state, locals.c('site_location'), siteOrigin(url));
  if (!e) return new Response('Datum trke još nije objavljen.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  return new Response(icsFile(e, url.host), { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="omoljacki-letnji-galop.ics"', 'Cache-Control': 'no-cache' } });
};

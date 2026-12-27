import type { APIRoute } from 'astro';
import { slugify } from '../../../lib/db';
import { getRace, listResults } from '../../../lib/results';
import { makeXlsx } from '../../../lib/xlsx';

const HEAD = ['Plasman', 'Startni broj', 'Ime i prezime', 'Kategorija', 'Plasman u kategoriji', 'Vreme', 'Pol', 'Status'];
const cell = (v: unknown) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // da se u Excel-u ne izvrši kao formula
  return `"${s.replace(/"/g, '""')}"`;
};

// ?trka=ID&f=csv|xlsx izvozi nacrt te trke; ?sablon=1 daje prazan šablon za uvoz.
export const GET: APIRoute = async ({ url, locals }) => {
  const db = (locals as any).runtime?.env?.DB;
  const csv = url.searchParams.get('f') !== 'xlsx';
  let rows: (string | number | null)[][] = [], name = 'sablon-rezultati', sheet = 'Rezultati';
  if (!url.searchParams.has('sablon')) {
    if (!db) return new Response('Baza nije povezana', { status: 503 });
    const race = await getRace(db, Number(url.searchParams.get('trka')) || null);
    if (!race) return new Response('Nije pronađeno', { status: 404 });
    rows = (await listResults(db, race.id)).map((r) => [r.place, r.bib, r.name, r.category, r.cat_place, r.time, r.gender === 'Z' ? 'Ž' : r.gender, r.status]);
    name = `rezultati-${race.year}-${slugify(race.name)}`; sheet = `${race.year} ${race.name}`;
  }
  const body = csv ? `\uFEFF${[HEAD, ...rows].map((r) => r.map(cell).join(';')).join('\r\n')}` : makeXlsx(sheet, [HEAD, ...rows], [10, 13, 30, 26, 21, 12, 8, 10]);
  return new Response(body as BodyInit, {
    headers: {
      'Content-Type': csv ? 'text/csv; charset=utf-8' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${name}.${csv ? 'csv' : 'xlsx'}"`,
    },
  });
};

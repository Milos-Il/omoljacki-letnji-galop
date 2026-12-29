import type { APIRoute } from 'astro';
import { CATS, log, panel, SOURCES } from '../../../lib/activity';
import { actorOf, dataOf, exact, exportActivity, readFilters, type RegRow } from '../../../lib/activityview';
import { srPlural } from '../../../lib/util';

const MAX = 10000;
// Sprečava izvršavanje formula kada se CSV otvori u Excel-u.
const cell = (v: unknown) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };

// Izvoz sa istim filterima kao na strani Aktivnosti (samo administrator, proverava middleware).
export const GET: APIRoute = async ({ url, locals }) => {
  const db = (locals as any).runtime?.env?.DB;
  if (!db) return new Response('Baza nije povezana', { status: 503 });
  const f = readFilters(url.searchParams), rows = await exportActivity(db, f, MAX), reg = f.tab === 'prijave';
  const out = reg
    ? [['Vreme prijave', 'Takmičar', 'Startni broj', 'Trka', 'Kategorija', 'Izvor', 'Prijava postoji'], ...(rows as RegRow[]).map((r) => [exact(r.at), r.person, dataOf(r).bib ?? '', r.race, r.category, SOURCES[r.source], r.now_id != null ? 'Da' : 'Ne'])]
    : [['Vreme', 'Aktivnost', 'Vrsta', 'Osoba', 'Opis', 'Broj obuhvaćenih', 'Korisnik', 'Izvor', 'Lokacija'], ...rows.map((r) => [exact(r.at), r.title, CATS[r.cat], r.person, r.text, r.n, actorOf(r), SOURCES[r.source], r.place])];
  await log(db, panel(locals), { type: 'sys.history', text: `${rows.length} ${srPlural(rows.length, 'aktivnost', 'aktivnosti', 'aktivnosti')}`, n: Math.max(1, rows.length), obj: ['korisnici', ''], uniq: `istorija:${locals.admin?.id}:${Math.floor(Date.now() / 6e4)}` }).run();
  return new Response('\uFEFF' + out.map((r) => r.map(cell).join(';')).join('\r\n'), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${reg ? 'istorija-prijava' : 'aktivnosti'}.csv"` },
  });
};

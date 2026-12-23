import type { APIRoute } from 'astro';
import { listRegistrations } from '../../../lib/admin';
import { fmtBib, formatDbDate, genderLabel, statusLabel } from '../../../lib/util';

// Sprečava izvršavanje formula kada se CSV otvori u Excel-u.
const cell = (v: unknown) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

export const GET: APIRoute = async ({ url, locals }) => {
  const db = (locals as any).runtime?.env?.DB;
  if (!db) return new Response('Baza nije povezana', { status: 503 });

  const rows = await listRegistrations(db, url.searchParams);
  const header = ['Startni broj', 'Ime', 'Prezime', 'Trka', 'Godine', 'Pol', 'Kategorija', 'Telefon', 'Status', 'Prijavljen'];
  const lines = [header.map(cell).join(';')];
  for (const r of rows) {
    lines.push(
      [
        fmtBib(r.bib, r.bib_pad),
        r.first_name,
        r.last_name,
        r.distance_name,
        r.age,
        genderLabel(r.gender),
        r.category ?? '',
        r.phone,
        statusLabel(r.status),
        formatDbDate(r.created_at),
      ]
        .map(cell)
        .join(';'),
    );
  }

  return new Response('\uFEFF' + lines.join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="prijave.csv"',
    },
  });
};

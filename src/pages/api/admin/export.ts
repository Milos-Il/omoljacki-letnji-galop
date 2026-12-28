import type { APIRoute } from 'astro';
import { log, panel } from '../../../lib/activity';
import { listRegistrations, payState, PAY_LABEL } from '../../../lib/admin';
import { fmtBib, formatDbDate, formatLocal, genderLabel, srPlural, statusLabel } from '../../../lib/util';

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
  const header = ['Startni broj', 'Ime', 'Prezime', 'Trka', 'Godine', 'Pol', 'Kategorija', 'Telefon', 'Status', 'Prijavljen', 'Veličina majice', 'Uplata', 'Uplaćen iznos (RSD)', 'Datum uplate'];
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
        r.shirt ?? '',
        PAY_LABEL[payState(r as any)],
        r.paid_at ? (r.paid_amount ?? r.fee ?? '') : '',
        r.paid_at ? formatLocal(r.paid_at).slice(0, 11) : '',
      ]
        .map(cell)
        .join(';'),
    );
  }

  // Fajl sadrži lične podatke, pa se beleži ko ga je preuzeo (najviše jednom u minutu).
  await log(db, panel(locals), { type: 'sys.export', text: `${rows.length} ${srPlural(rows.length, 'prijava', 'prijave', 'prijava')}`, n: rows.length, obj: ['prijave', ''], uniq: `izvoz:${locals.admin?.id}:${Math.floor(Date.now() / 6e4)}` }).run();

  return new Response('\uFEFF' + lines.join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="prijave.csv"',
    },
  });
};

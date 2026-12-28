import type { APIRoute } from 'astro';
import { log, panel } from '../../../lib/activity';
import { dumpPart } from '../../../lib/rezerva';

// GET ?od=tabela:red&foto=1 vraća jedan deo SQL kopije i zaglavlje X-Dalje. Delove spaja pregledač (public/js/adminrezerva.js).
export const GET: APIRoute = async ({ url, locals }) => {
  const db = (locals as any).runtime?.env?.DB;
  if (!db) return new Response('Baza nije povezana', { status: 503 });
  try {
    const p = await dumpPart(db, url.searchParams.get('od') ?? '', url.searchParams.get('foto') === '1');
    return new Response(p.sql, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Dalje': p.next, 'X-Tabela': p.table } });
  } catch (e) {
    console.error('Backup failed', e);
    return new Response('Kopija nije uspela', { status: 500 });
  }
};

// Pamti kada je kopija uspešno preuzeta, da panel može da podseti.
export const POST: APIRoute = async ({ locals }) => {
  const db = (locals as any).runtime?.env?.DB;
  if (!db) return new Response(null, { status: 503 });
  await db.batch([
    log(db, panel(locals), { type: 'sys.backup', obj: ['korisnici', ''], uniq: `kopija:${locals.admin?.id}:${Math.floor(Date.now() / 6e4)}` }),
    db.prepare("INSERT INTO settings (key, value) VALUES ('last_backup', datetime('now')) ON CONFLICT (key) DO UPDATE SET value = excluded.value"),
  ]);
  return new Response(null, { status: 204 });
};

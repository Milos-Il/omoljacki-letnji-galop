import type { APIRoute } from 'astro';
import { CHANGED, log, SITE } from '../../lib/activity';
import { allowForm } from '../../lib/limit';
import { str } from '../../lib/util';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  const fd = await request.formData();

  if (str(fd, 'website')) return redirect('/kontakt?sent=1#povratne-informacije', 303);

  const name = str(fd, 'name', 80);
  const email = str(fd, 'email', 120);
  const body = str(fd, 'body', 2000);

  if (!db || !name || !body || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return redirect('/kontakt?err=1#povratne-informacije', 303);
  }

  // Ista poruka poslata ponovo (dvoklik, osvežavanje) ne upisuje se drugi put.
  const again = await db.prepare("SELECT 1 FROM messages WHERE email = ? AND body = ? AND created_at > datetime('now', '-1 hour')").bind(email, body).first();
  if (again) return redirect('/kontakt?sent=1#povratne-informacije', 303);
  if (!(await allowForm(db, request, 'kontakt'))) return redirect('/kontakt?err=limit#povratne-informacije', 303);

  // U istoriju ide samo ime pošiljaoca, bez e-adrese i teksta poruke.
  await db.batch([
    db.prepare("INSERT INTO messages (name, email, body) SELECT ?1, ?2, ?3 WHERE NOT EXISTS (SELECT 1 FROM messages WHERE email = ?2 AND body = ?3 AND created_at > datetime('now', '-1 hour'))").bind(name, email, body),
    log(db, SITE, { type: 'msg.new', person: name, obj: ['poruka', null] }, CHANGED),
  ]);
  return redirect('/kontakt?sent=1#povratne-informacije', 303);
};

import type { APIRoute } from 'astro';
import { log, SYSTEM } from '../../../lib/activity';
import { checkPassword, fakeCheck, loginAttempt, makeToken } from '../../../lib/auth';
import { getSecret } from '../../../lib/db';
import { str } from '../../../lib/util';

export const POST: APIRoute = async ({ request, locals, cookies, redirect, url }) => {
  const db = (locals as any).runtime?.env?.DB;
  const fd = await request.formData();
  const username = str(fd, 'username', 60);
  const password = str(fd, 'password', 200);

  const failed = async () => {
    await new Promise((r) => setTimeout(r, 500)); // usporava pogađanje lozinke
    return redirect('/dashboard/login?err=1', 303);
  };
  if (!db || !username || !password) return failed();

  const address = request.headers.get('cf-connecting-ip') ?? 'local';
  const forget = await loginAttempt(db, await getSecret(db), address, username);
  if (!forget) {
    // Jedan zapis na 15 minuta, bez adrese i unetog imena, da pogađanje lozinke ne može da zatrpa istoriju.
    try { await log(db, SYSTEM, { type: 'auth.blocked', text: 'Previše neuspešnih pokušaja u kratkom vremenu', obj: ['korisnici', ''], uniq: `blok:${Math.floor(Date.now() / 9e5)}` }).run(); } catch (e) { console.error('Log failed', e); }
    return redirect('/dashboard/login?err=2', 303);
  }

  const user = await db.prepare('SELECT id, password_hash, ver FROM admin_users WHERE username = ?').bind(username).first();
  if (!user) await fakeCheck(password);
  if (!user || !(await checkPassword(password, user.password_hash))) return failed();
  await forget();

  cookies.set('adm', await makeToken(await getSecret(db), user.id, user.ver), {
    httpOnly: true,
    secure: url.protocol === 'https:',
    sameSite: 'strict',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return redirect('/dashboard', 303);
};

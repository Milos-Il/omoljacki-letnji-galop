import type { APIRoute } from 'astro';
import { checkPassword, hashPassword, makeToken } from '../../../lib/auth';
import { getSecret } from '../../../lib/db';
import { int, str } from '../../../lib/util';

export const POST: APIRoute = async ({ request, locals, cookies, redirect, url }) => {
  const db = (locals as any).runtime?.env?.DB;
  const me = locals.admin;
  const back = (q: string) => redirect(`/dashboard/${me?.mustChange && q.startsWith('err=') ? 'nova-lozinka' : 'korisnici'}?${q}`, 303);
  if (!db || !me) return back('err=db');

  const fd = await request.formData();
  const action = str(fd, 'action', 10);
  const id = int(fd, 'id');

  // Sa početnom lozinkom je dozvoljeno samo da promeniš sopstvenu.
  if (me.mustChange && !(action === 'password' && id === me.id)) return back('err=invalid');

  if (action === 'add') {
    const username = str(fd, 'username', 30).toLowerCase();
    const password = str(fd, 'password', 100);
    if (!/^[a-z0-9._-]{3,30}$/.test(username)) return back('err=username');
    if (password.length < 6) return back('err=short');
    const exists = await db.prepare('SELECT id FROM admin_users WHERE username = ?').bind(username).first();
    if (exists) return back('err=taken');
    await db
      .prepare('INSERT INTO admin_users (username, password_hash, must_change) VALUES (?, ?, 0)')
      .bind(username, await hashPassword(password))
      .run();
    return back('msg=saved');
  }

  if (action === 'password' && id != null) {
    const password = str(fd, 'password', 100);
    if (password.length < 6) return back('err=short');
    const target = await db.prepare('SELECT id, password_hash, ver FROM admin_users WHERE id = ?').bind(id).first();
    if (!target) return back('err=invalid');

    // Za sopstvenu lozinku traži se trenutna.
    if (id === me.id && !(await checkPassword(str(fd, 'current', 100), target.password_hash))) return back('err=current');
    if (me.mustChange && (await checkPassword(password, target.password_hash))) return back('err=same');

    const ver = target.ver + 1;
    await db
      .prepare('UPDATE admin_users SET password_hash = ?, ver = ?, must_change = 0 WHERE id = ?')
      .bind(await hashPassword(password), ver, id)
      .run();

    // Menja se sopstvena lozinka: ostaješ prijavljen sa novom sesijom. Ostali korisnici se odjavljuju.
    if (id === me.id) {
      cookies.set('adm', await makeToken(await getSecret(db), id, ver), {
        httpOnly: true,
        secure: url.protocol === 'https:',
        sameSite: 'strict',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      });
    }
    return back('msg=saved');
  }

  if (action === 'delete' && id != null) {
    if (id === me.id) return back('err=self');
    const n = await db.prepare('SELECT COUNT(*) AS n FROM admin_users').first();
    if ((n?.n ?? 0) <= 1) return back('err=last');
    await db.prepare('DELETE FROM admin_users WHERE id = ?').bind(id).run();
    return back('msg=deleted');
  }

  return back('err=invalid');
};

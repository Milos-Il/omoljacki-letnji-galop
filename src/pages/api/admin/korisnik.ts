import type { APIRoute } from 'astro';
import { CHANGED, log, panel } from '../../../lib/activity';
import { checkPassword, hashPassword, makeToken } from '../../../lib/auth';
import { getSecret } from '../../../lib/db';
import { isRole, MIN_PASSWORD, ROLES } from '../../../lib/roles';
import { int, str } from '../../../lib/util';

export const POST: APIRoute = async ({ request, locals, cookies, redirect, url }) => {
  const db = (locals as any).runtime?.env?.DB;
  const me = locals.admin;
  const back = (q: string) => redirect(`/dashboard/${me?.mustChange && q.startsWith('err=') ? 'nova-lozinka' : 'korisnici'}?${q}`, 303);
  if (!db || !me) return back('err=db');

  const fd = await request.formData();
  const action = str(fd, 'action', 10);
  const id = int(fd, 'id');
  const who = panel(locals);

  // Sa početnom lozinkom je dozvoljeno samo da promeniš sopstvenu.
  if (me.role !== 'admin' && !me.mustChange) return new Response('Forbidden', { status: 403 });
  if (me.mustChange && !(action === 'password' && id === me.id)) return back('err=invalid');

  if (action === 'add') {
    const username = str(fd, 'username', 30).toLowerCase();
    const password = str(fd, 'password', 100);
    const role = str(fd, 'role', 10);
    if (!isRole(role)) return back('err=role');
    if (!/^[a-z0-9._-]{3,30}$/.test(username)) return back('err=username');
    if (password.length < MIN_PASSWORD) return back('err=short');
    const exists = await db.prepare('SELECT id FROM admin_users WHERE username = ?').bind(username).first();
    if (exists) return back('err=taken');
    await db.batch([
      db.prepare('INSERT INTO admin_users (username, password_hash, must_change, role) VALUES (?, ?, 0, ?)').bind(username, await hashPassword(password), role),
      log(db, who, { type: 'user.add', text: `${username} · ${ROLES[role].label}`, obj: ['korisnik', null] }, CHANGED),
      // Obaveštenja nastala pre otvaranja naloga nisu nova za njega.
      db.prepare('INSERT OR REPLACE INTO notif_read (user_id, last_id) SELECT id, (SELECT MAX(id) FROM activity) FROM admin_users WHERE username = ?').bind(username),
    ]);
    return back('msg=saved');
  }

  if (action === 'password' && id != null) {
    const password = str(fd, 'password', 100);
    if (password.length < MIN_PASSWORD) return back('err=short');
    const target = await db.prepare('SELECT id, username, password_hash, ver FROM admin_users WHERE id = ?').bind(id).first();
    if (!target) return back('err=invalid');

    // Za sopstvenu lozinku traži se trenutna.
    if (id === me.id && !(await checkPassword(str(fd, 'current', 100), target.password_hash))) return back('err=current');
    if (me.mustChange && (await checkPassword(password, target.password_hash))) return back('err=same');

    const ver = target.ver + 1;
    await db.batch([
      db.prepare('UPDATE admin_users SET password_hash = ?, ver = ?, must_change = 0 WHERE id = ?').bind(await hashPassword(password), ver, id),
      log(db, who, { type: 'user.password', text: id === me.id ? `${target.username} (sopstvena)` : target.username, obj: ['korisnik', id] }, CHANGED),
    ]);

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

  // Uloga: ne sopstvena, i uvek mora da ostane bar jedan administrator (provera je u samom upitu).
  if (action === 'role' && id != null) {
    const role = str(fd, 'role', 10);
    if (!isRole(role)) return back('err=role');
    if (id === me.id) return back('err=selfrole');
    const old: any = await db.prepare('SELECT username, role FROM admin_users WHERE id = ?').bind(id).first();
    if (!old) return back('err=invalid');
    if (old.role === role) return back('msg=saved');
    const [r] = await db.batch([
      db.prepare("UPDATE admin_users SET role = ?1 WHERE id = ?2 AND role <> ?1 AND (?1 = 'admin' OR EXISTS (SELECT 1 FROM admin_users WHERE role = 'admin' AND id <> ?2))").bind(role, id),
      log(db, who, { type: 'user.role', text: old.username, obj: ['korisnik', id], changes: [{ f: 'Uloga', from: ROLES[old.role as keyof typeof ROLES]?.label ?? old.role, to: ROLES[role].label }] }, CHANGED),
    ]);
    return back(r.meta.changes ? 'msg=saved' : 'err=last');
  }

  if (action === 'delete' && id != null) {
    if (id === me.id) return back('err=self');
    const old: any = await db.prepare('SELECT username FROM admin_users WHERE id = ?').bind(id).first();
    if (!old) return back('msg=deleted');
    const [r] = await db.batch([
      db.prepare("DELETE FROM admin_users WHERE id = ?1 AND EXISTS (SELECT 1 FROM admin_users WHERE role = 'admin' AND id <> ?1)").bind(id),
      log(db, who, { type: 'user.delete', text: old.username, obj: ['korisnik', id] }, CHANGED),
      db.prepare('DELETE FROM notif_read WHERE user_id = ?1 AND NOT EXISTS (SELECT 1 FROM admin_users WHERE id = ?1)').bind(id),
    ]);
    return back(r.meta.changes ? 'msg=deleted' : 'err=last');
  }

  return back('err=invalid');
};

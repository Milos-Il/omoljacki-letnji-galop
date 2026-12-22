import type { APIRoute } from 'astro';
import { checkPassword, makeToken } from '../../../lib/auth';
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

  const user = await db.prepare('SELECT id, password_hash, ver FROM admin_users WHERE username = ?').bind(username).first();
  if (!user || !(await checkPassword(password, user.password_hash))) return failed();

  cookies.set('adm', await makeToken(await getSecret(db), user.id, user.ver), {
    httpOnly: true,
    secure: url.protocol === 'https:',
    sameSite: 'strict',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return redirect('/dashboard', 303);
};

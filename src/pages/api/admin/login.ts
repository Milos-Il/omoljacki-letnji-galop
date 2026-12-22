import type { APIRoute } from 'astro';
import { getCreds, makeToken, safeEqual } from '../../../lib/auth';
import { str } from '../../../lib/util';

export const POST: APIRoute = async ({ request, locals, cookies, redirect, url }) => {
  const creds = getCreds((locals as any).runtime?.env);
  const fd = await request.formData();
  const user = str(fd, 'username', 100);
  const pass = str(fd, 'password', 200);

  const okUser = safeEqual(user, creds.user);
  const okPass = safeEqual(pass, creds.pass);

  if (!(okUser && okPass)) {
    await new Promise((r) => setTimeout(r, 500)); // usporava pogađanje lozinke
    return redirect('/dashboard/login?err=1', 303);
  }

  cookies.set('adm', await makeToken(creds.secret), {
    httpOnly: true,
    secure: url.protocol === 'https:',
    sameSite: 'strict',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return redirect('/dashboard', 303);
};

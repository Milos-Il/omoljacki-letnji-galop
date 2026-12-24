import { defineMiddleware } from 'astro:middleware';
import { verifyToken } from './lib/auth';
import { ensure, getSecret, getState } from './lib/db';
import { loadContent } from './lib/content';

export const onRequest = defineMiddleware(async (context, next) => {
  const env: any = (context.locals as any).runtime?.env ?? {};
  const db = env.DB;
  const path = context.url.pathname;

  const isApi = path.startsWith('/api/');
  const isMedia = path.startsWith('/foto/') || path.startsWith('/slika/') || path.startsWith('/staza/');
  const isAdminArea = path.startsWith('/dashboard') || path.startsWith('/api/admin');
  const isLogin = path === '/dashboard/login' || path === '/api/admin/login';

  context.locals.admin = null;
  context.locals.isAdmin = false;
  context.locals.isDefaultCreds = false;

  if (db) {
    try {
      await ensure(db);
    } catch (e) {
      console.error('DB init failed', e);
    }
  }

  if (db && isAdminArea) {
    try {
      const token = await verifyToken(await getSecret(db), context.cookies.get('adm')?.value);
      if (token) {
        const u = await db.prepare('SELECT id, username, ver FROM admin_users WHERE id = ?').bind(token.uid).first();
        if (u && u.ver === token.ver) {
          context.locals.admin = { id: u.id, username: u.username };
          context.locals.isAdmin = true;
          const c = await db.prepare('SELECT COUNT(*) AS n FROM admin_users WHERE must_change = 1').first();
          context.locals.isDefaultCreds = (c?.n ?? 0) > 0;
        }
      }
    } catch (e) {
      console.error('Auth check failed', e);
    }
  }

  if (isAdminArea && !isLogin && !context.locals.isAdmin) {
    return isApi ? new Response('Unauthorized', { status: 401 }) : context.redirect('/dashboard/login');
  }

  if (!isAdminArea && !isApi && !isMedia) {
    context.locals.state = await getState(db);
    const content = await loadContent(db);
    context.locals.c = content.c;
    context.locals.img = content.img;
    context.locals.lst = content.lst;
  }

  const res = await next();

  if (isAdminArea) {
    // Dashboard ne sme u pretragu niti u keš.
    const headers = new Headers(res.headers);
    headers.set('X-Robots-Tag', 'noindex, nofollow');
    headers.set('Cache-Control', 'no-store');
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
  }
  return res;
});

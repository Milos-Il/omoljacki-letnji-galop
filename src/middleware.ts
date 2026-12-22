import { defineMiddleware } from 'astro:middleware';
import { getCreds, verifyToken } from './lib/auth';
import { ensure, getState } from './lib/db';

export const onRequest = defineMiddleware(async (context, next) => {
  const env: any = (context.locals as any).runtime?.env ?? {};
  const db = env.DB;
  const path = context.url.pathname;

  const isApi = path.startsWith('/api/');
  const isAdminArea = path.startsWith('/dashboard') || path.startsWith('/api/admin');
  const isLogin = path === '/dashboard/login' || path === '/api/admin/login';

  const creds = getCreds(env);
  context.locals.isDefaultCreds = creds.isDefault;
  context.locals.isAdmin = await verifyToken(creds.secret, context.cookies.get('adm')?.value);

  if (db) {
    try {
      await ensure(db);
    } catch (e) {
      console.error('DB init failed', e);
    }
  }

  if (isAdminArea && !isLogin && !context.locals.isAdmin) {
    return isApi ? new Response('Unauthorized', { status: 401 }) : context.redirect('/dashboard/login');
  }

  if (!isAdminArea && !isApi) {
    context.locals.state = await getState(db);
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

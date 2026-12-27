import { defineMiddleware } from 'astro:middleware';
import { verifyToken } from './lib/auth';
import { ensure, getSecret, getState } from './lib/db';
import { loadContent, withDraft } from './lib/content';
import { canOpen, homeOf, isRole } from './lib/roles';

/** Prijavljeni korisnik panela iz kolačića, ili null. Nepoznata uloga = bez pristupa. */
async function signedIn(db: any, cookie?: string): Promise<App.Locals['admin']> {
  const token = await verifyToken(await getSecret(db), cookie);
  if (!token) return null;
  const u = await db.prepare('SELECT id, username, ver, must_change, role FROM admin_users WHERE id = ?').bind(token.uid).first();
  return u && u.ver === token.ver && isRole(u.role) ? { id: u.id, username: u.username, mustChange: u.must_change === 1, role: u.role } : null;
}

export const onRequest = defineMiddleware(async (context, next) => {
  const env: any = (context.locals as any).runtime?.env ?? {};
  const db = env.DB;
  // Astro i '//dashboard' vodi na /dashboard, pa se provera pristupa radi po stvarno pogođenoj ruti, a ne samo po tekstu adrese.
  // Adrese sa duplim kosim crtama se uz to odmah odbijaju.
  if (/\/{2,}/.test(context.url.pathname)) return new Response('Not found', { status: 404 });
  const path = context.url.pathname;
  const route = context.routePattern ?? '';

  const isApi = path.startsWith('/api/') || route.startsWith('/api/');
  const isMedia = path.startsWith('/foto/') || path.startsWith('/slika/') || path.startsWith('/staza/');
  const isAdminArea = [path, route].some((p) => p.startsWith('/dashboard') || p.startsWith('/api/admin'));
  const isLogin = path === '/dashboard/login' || path === '/api/admin/login';

  context.locals.admin = null;
  context.locals.isAdmin = false;
  context.locals.isDefaultCreds = false;

  if (db) {
    try {
      await ensure(db, env.ADMIN_INITIAL_PASSWORD);
    } catch (e) {
      console.error('DB init failed', e);
    }
  }

  if (db && isAdminArea) {
    try {
      const u = await signedIn(db, context.cookies.get('adm')?.value);
      if (u) {
        context.locals.admin = u;
        context.locals.isAdmin = true;
        const c = await db.prepare('SELECT COUNT(*) AS n FROM admin_users WHERE must_change = 1').first();
        context.locals.isDefaultCreds = (c?.n ?? 0) > 0;
      }
    } catch (e) {
      console.error('Auth check failed', e);
    }
  }

  if (isAdminArea && !isLogin && !context.locals.isAdmin) {
    return isApi ? new Response('Unauthorized', { status: 401 }) : context.redirect('/dashboard/login');
  }

  // Dok ima početnu lozinku, nalog može samo da je promeni ili da se odjavi (korisnik.ts dodatno proverava akciju).
  if (isAdminArea && !isLogin && context.locals.admin?.mustChange) {
    const allowed = path === '/dashboard/nova-lozinka' || path === '/api/admin/korisnik' || path === '/api/admin/logout';
    if (!allowed) return isApi ? new Response('Password change required', { status: 403 }) : context.redirect('/dashboard/nova-lozinka');
  }

  // Prava po ulozi. Proverava se stvarno pogođena ruta, a ono što nije izričito dozvoljeno je zatvoreno.
  const me = context.locals.admin;
  if (isAdminArea && !isLogin && me && !me.mustChange && !canOpen(me.role, route)) {
    return isApi ? new Response('Forbidden', { status: 403 }) : context.redirect(homeOf(me.role));
  }

  if (route === '/404' || (!isAdminArea && !isApi && !isMedia)) {
    const [state, content] = await Promise.all([getState(db), loadContent(db)]);
    context.locals.state = state;
    context.locals.srcset = content.srcset;
    context.locals.c = content.c;
    context.locals.img = content.img;
    context.locals.lst = content.lst;
    // Pregled nacrta rezultata (samo administrator) i strane posle prijave u panelu. Nesačuvana polja stižu POST-om, važe samo za taj prikaz i nigde se ne upisuju.
    if (db && ((route === '/prijava' && context.url.searchParams.has('pregled')) || (route === '/rezultati' && context.url.searchParams.has('nacrt')))) {
      try {
        const u = await signedIn(db, context.cookies.get('adm')?.value);
        if (u?.role === 'admin' && !u.mustChange) {
          context.locals.preview = true;
          if (route === '/prijava' && context.request.method === 'POST') context.locals.c = withDraft(content.c, await context.request.formData());
        }
      } catch (e) {
        console.error('Preview failed', e);
      }
    }
  }

  const res = await next();

  if (isAdminArea) {
    // Dashboard ne sme u pretragu niti u keš.
    const headers = new Headers(res.headers);
    headers.set('X-Robots-Tag', 'noindex, nofollow');
    headers.set('Cache-Control', 'no-store');
    headers.set('X-Frame-Options', 'DENY');
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Referrer-Policy', 'same-origin');
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
  }
  // Javne strane: osnovna zaštita. SAMEORIGIN jer panel prikazuje pravu stranu u pregledu sadržaja.
  if ((res.headers.get('Content-Type') ?? '').startsWith('text/html')) {
    const headers = new Headers(res.headers);
    headers.set('X-Frame-Options', 'SAMEORIGIN');
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
  }
  return res;
});

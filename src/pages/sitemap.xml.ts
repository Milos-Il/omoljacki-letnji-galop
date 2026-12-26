import type { APIRoute } from 'astro';
import { siteOrigin } from '../lib/util';

const PAGES = ['/', '/o-nama', '/trke', '/nagrade', '/rezultati', '/galerija', '/kontakt', '/prijava', '/postani-partner', '/pravila', '/privatnost'];

export const GET: APIRoute = async ({ url, locals }) => {
  const db = (locals as any).runtime?.env?.DB;
  const paths = locals.c('seo_index') === '1' ? [...PAGES, ...locals.state.races.map((r) => `/trke/${r.slug}`)] : [];
  if (db && paths.length) {
    try {
      const rows = (await db.prepare('SELECT DISTINCT album_id AS id FROM photos ORDER BY album_id').all()).results as any[];
      paths.push(...rows.map((r) => `/galerija/${r.id}`));
    } catch (e) {
      console.error('sitemap albums failed', e);
    }
  }
  const o = siteOrigin(url);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `  <url><loc>${o}${encodeURI(p)}</loc></url>`).join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
};

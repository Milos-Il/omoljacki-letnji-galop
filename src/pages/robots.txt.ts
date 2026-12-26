import type { APIRoute } from 'astro';
import { siteOrigin } from '../lib/util';

// Panel se ovde namerno ne navodi: zatvoren je prijavom i ima svoj noindex. Ovo nije bezbednosna zaštita.
export const GET: APIRoute = ({ url, locals }) =>
  new Response(`User-agent: *\nDisallow: /api/\n${locals.c('seo_index') === '1' ? `\nSitemap: ${siteOrigin(url)}/sitemap.xml\n` : ''}`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });

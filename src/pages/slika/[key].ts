import type { APIRoute } from 'astro';
import { imageKeys, raceImageSlug } from '../../data/fields';
import { SMALL } from '../../lib/images';

export const GET: APIRoute = async ({ params, locals }) => {
  const db = (locals as any).runtime?.env?.DB;
  const key = params.key ?? '';
  const base = key.endsWith(SMALL) ? key.slice(0, -SMALL.length) : key;
  if (!db || !(imageKeys.has(base) || raceImageSlug(base) || /^sp_[a-f0-9]{16}$/.test(key))) return new Response('Not found', { status: 404 });
  const row = await db.prepare('SELECT data FROM site_images WHERE key = ?').bind(key).first();
  if (!row) return new Response('Not found', { status: 404 });
  const bin = atob(row.data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Response(bytes, {
    headers: {
      'Content-Type': bytes[0] === 0x89 ? 'image/png' : 'image/jpeg',
      'Cache-Control': 'public, max-age=31536000, immutable', // URL nosi ?v= pa se nova slika odmah vidi
      'X-Content-Type-Options': 'nosniff',
    },
  });
};

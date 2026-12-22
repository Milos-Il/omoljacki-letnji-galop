import type { APIRoute } from 'astro';
import { imageKeys } from '../../data/fields';

export const GET: APIRoute = async ({ params, locals }) => {
  const db = (locals as any).runtime?.env?.DB;
  const key = params.key ?? '';
  if (!db || !imageKeys.has(key)) return new Response('Not found', { status: 404 });
  const row = await db.prepare('SELECT data FROM site_images WHERE key = ?').bind(key).first();
  if (!row) return new Response('Not found', { status: 404 });
  const bin = atob(row.data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Response(bytes, {
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'public, max-age=31536000, immutable', // URL nosi ?v= pa se nova slika odmah vidi
      'X-Content-Type-Options': 'nosniff',
    },
  });
};

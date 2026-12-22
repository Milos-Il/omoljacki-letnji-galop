// Korisnici dashboarda su u bazi (tabela admin_users). Lozinke se čuvaju kao PBKDF2 hash,
// a sesija je potpisan kolačić koji sadrži id korisnika i "verziju" lozinke:
// promena lozinke ili brisanje korisnika odmah poništava njegove sesije.

const enc = new TextEncoder();
const DAY = 86400000;
const ITER = 100000; // Cloudflare Workers dozvoljava najviše 100000 iteracija

const toB64 = (buf: ArrayBuffer | Uint8Array): string => {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s);
};
const fromB64 = (s: string): Uint8Array => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derive(pw: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

export async function hashPassword(pw: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(pw, salt, ITER);
  return `pbkdf2$${ITER}$${toB64(salt)}$${toB64(hash)}`;
}

export async function checkPassword(pw: string, stored: string): Promise<boolean> {
  const [kind, it, salt, hash] = stored.split('$');
  if (kind !== 'pbkdf2' || !it || !salt || !hash) return false;
  const d = await derive(pw, fromB64(salt), Number(it));
  return safeEqual(toB64(d), hash);
}

export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

async function hmac(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function makeToken(secret: string, uid: number, ver: number): Promise<string> {
  const body = `${uid}.${ver}.${Date.now() + 7 * DAY}`;
  return `${body}.${await hmac(secret, body)}`;
}

export async function verifyToken(secret: string, token?: string): Promise<{ uid: number; ver: number } | null> {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 4) return null;
  const [uid, ver, exp, sig] = parts;
  if (Number(exp) < Date.now()) return null;
  if (!safeEqual(sig, await hmac(secret, `${uid}.${ver}.${exp}`))) return null;
  return { uid: Number(uid), ver: Number(ver) };
}

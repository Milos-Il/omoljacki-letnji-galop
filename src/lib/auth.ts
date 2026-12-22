// Jednostavna prijava admina: korisničko ime i lozinka iz Cloudflare podešavanja,
// sesija u potpisanom kolačiću (HttpOnly). Dok se ne postave ADMIN_USER / ADMIN_PASSWORD,
// koristi se admin / admin (dashboard prikazuje upozorenje).

const enc = new TextEncoder();
const DAY = 86400000;

export type Creds = { user: string; pass: string; secret: string; isDefault: boolean };

export function getCreds(env: any): Creds {
  const user = env?.ADMIN_USER || 'admin';
  const pass = env?.ADMIN_PASSWORD || 'admin';
  // Potpisni ključ zavisi od lozinke: promena lozinke poništava sve postojeće sesije.
  const secret = env?.SESSION_SECRET || `${user}:${pass}:galop-session`;
  return { user, pass, secret, isDefault: !env?.ADMIN_PASSWORD };
}

async function hmac(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export async function makeToken(secret: string): Promise<string> {
  const exp = String(Date.now() + 7 * DAY);
  return `${exp}.${await hmac(secret, exp)}`;
}

export async function verifyToken(secret: string, token?: string): Promise<boolean> {
  if (!token) return false;
  const [exp, sig] = token.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEqual(sig, await hmac(secret, exp));
}

import { hmac } from './auth';
import { getSecret } from './db';

const DAY = 864e5;
/** Pravila po obrascu: [najviše slanja, u koliko minuta]. Prijava je šira jer jedna osoba često prijavljuje porodicu ili klub. */
const RULES = { prijava: [[15, 10], [80, 1440]], kontakt: [[4, 10], [15, 1440]] } as const;

/**
 * Upisuje jedno slanje obrasca sa mreže posetioca. Vraća false kad je granica pređena.
 * Adresa se čuva samo kao nepovratan otisak (HMAC sa tajnom iz baze) i briše se posle 24 sata.
 */
export async function allowForm(db: any, request: Request, form: keyof typeof RULES): Promise<boolean> {
  const address = request.headers.get('cf-connecting-ip') ?? 'local';
  // IPv6 korisnik obično ima ceo /64 opseg, pa se broji prefiks.
  const net = address.includes(':') ? address.split(':').slice(0, 4).join(':') : address;
  const now = Date.now();
  try {
    const ip = await hmac(await getSecret(db), `form:${net}`);
    const [, r] = await db.batch([
      db.prepare('DELETE FROM form_hits WHERE at < ?').bind(now - DAY),
      // Provera i upis su jedan upit, pa ni istovremena slanja ne mogu da pređu granicu.
      db
        .prepare(`INSERT INTO form_hits (form, ip, at) SELECT ?1, ?2, ?3 WHERE ${RULES[form].map(([max, min]) => `(SELECT COUNT(*) FROM form_hits WHERE form = ?1 AND ip = ?2 AND at > ${now - min * 6e4}) < ${max}`).join(' AND ')}`)
        .bind(form, ip, now),
    ]);
    return r.meta.changes > 0;
  } catch (e) {
    console.error('Form limit failed', e);
    return true; // kvar brojača ne sme da zaustavi prijave
  }
}

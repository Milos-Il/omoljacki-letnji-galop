import type { APIRoute } from 'astro';
import { fmtBib, int, str } from '../../lib/util';
import { CHANGED, log, SITE } from '../../lib/activity';
import { nextBib, withBib } from '../../lib/bib';
import { shirtSizes } from '../../lib/content';
import { allowForm } from '../../lib/limit';

export const POST: APIRoute = async ({ request, locals, redirect, cookies, url }) => {
  const db = (locals as any).runtime?.env?.DB;
  const cookie = { path: '/prijava', httpOnly: true, sameSite: 'lax' as const, secure: url.protocol === 'https:' };
  let sent: Record<string, string> | null = null;
  // Kad prijava ne prođe, uneti podaci se vraćaju u obrazac preko kratkotrajnog kolačića (ne kroz adresu). Strana ga odmah briše.
  const fail = (code: string) => {
    if (sent) cookies.set('reg_form', sent, { ...cookie, maxAge: 300 });
    return redirect(`/prijava?err=${code}`, 303);
  };
  if (!db) return fail('db');

  const fd = await request.formData();

  // Zamka za botove: skriveno polje mora ostati prazno.
  if (str(fd, 'website')) return redirect('/prijava?ok=1#potvrda', 303);

  sent = Object.fromEntries(Object.entries({ first_name: 60, last_name: 60, phone: 25, gender: 1, age: 3, distance_id: 10, shirt: 20 }).map(([k, max]) => [k, str(fd, k, max)]));

  const ev = await db.prepare('SELECT registration_open FROM event WHERE id = 1').first();
  if (!ev?.registration_open) return fail('closed');

  const firstName = str(fd, 'first_name', 60);
  const lastName = str(fd, 'last_name', 60);
  const phone = str(fd, 'phone', 25);
  const gender = str(fd, 'gender', 1);
  const age = int(fd, 'age');
  const distanceId = int(fd, 'distance_id');

  if (!firstName || !lastName || (gender !== 'M' && gender !== 'Z') || distanceId == null) return fail('invalid');
  if (age == null || age < 3 || age > 99) return fail('age');
  if (!/^\+?[0-9][0-9 /().-]{5,23}$/.test(phone)) return fail('phone');
  const sizes = await shirtSizes(db);
  const shirt = str(fd, 'shirt', 20);
  if (sizes.length && !sizes.includes(shirt)) return fail('shirt');
  if (str(fd, 'consent') !== 'on') return fail('consent');

  const dist = await db.prepare('SELECT id, name, fee, bib_pad FROM distances WHERE id = ? AND visible = 1').bind(distanceId).first();
  if (!dist) return fail('distance');

  // Broji se tek ispravna prijava, pa greška u kucanju ne troši granicu.
  if (!(await allowForm(db, request, 'prijava'))) return fail('limit');

  const dup = await db
    .prepare(
      'SELECT id FROM registrations WHERE first_name = ? COLLATE NOCASE AND last_name = ? COLLATE NOCASE AND phone = ? AND distance_id = ?',
    )
    .bind(firstName, lastName, phone, distanceId)
    .first();
  if (dup) return fail('duplicate');

  const cat = await db
    .prepare('SELECT name FROM categories WHERE age_from <= ? AND age_to >= ? ORDER BY age_from LIMIT 1')
    .bind(age, age)
    .first();

  // Broj, prijava i zapis u istoriji upisuju se zajedno. Uslov sprečava da ista prijava poslata dvaput u istom trenutku prođe dva puta.
  let bib: number | null = null;
  const [ins]: any[] = await withBib<any[]>(
    () => nextBib(db, dist.id),
    (n) => {
      bib = n;
      return db.batch([
        db
          .prepare(
            `INSERT INTO registrations (first_name, last_name, distance_id, distance_name, age, gender, phone, category, shirt, consent, status, bib)
             SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 1, 'prijavljen', ?10
             WHERE NOT EXISTS (SELECT 1 FROM registrations WHERE first_name = ?1 COLLATE NOCASE AND last_name = ?2 COLLATE NOCASE AND phone = ?7 AND distance_id = ?3)`,
          )
          .bind(firstName, lastName, dist.id, dist.name, age, gender, phone, cat?.name ?? null, sizes.length ? shirt : null, n),
        log(db, SITE, {
          type: 'reg.new', person: `${firstName} ${lastName}`, text: [dist.name, n != null && `#${fmtBib(n, dist.bib_pad)}`].filter(Boolean).join(' · '),
          obj: ['prijava', null], race: { id: dist.id, name: dist.name }, category: cat?.name ?? null, extra: { bib: n == null ? null : fmtBib(n, dist.bib_pad) },
        }, CHANGED),
      ]);
    },
  );
  if (!ins.meta.changes) return fail('duplicate');

  // Kratkotrajan kolačić samo za ekran posle prijave: uputstvo za uplatu i startni broj (podaci ne idu u adresu).
  cookies.set('reg_ok', { n: `${firstName} ${lastName}`, d: dist.name, f: dist.fee ?? null, b: bib == null ? null : fmtBib(bib, dist.bib_pad), i: dist.id }, { ...cookie, maxAge: 60 * 30 });
  cookies.delete('reg_form', { path: '/prijava' });
  return redirect('/prijava?ok=1#potvrda', 303);
};

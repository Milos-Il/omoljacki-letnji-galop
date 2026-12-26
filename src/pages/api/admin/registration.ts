import type { APIRoute } from 'astro';
import { int, safeBack, str } from '../../../lib/util';
import { assignBib } from '../../../lib/bib';
import { shirtSizes } from '../../../lib/content';

// Evidentiranje uplate prebacuje prijavu u „Spreman“, a poništavanje je vraća u „Prijavljen“.
// Obrnuto ne važi: „Spreman“ može i bez uplate (gosti, pokloni), i takve prijave poništavanje ne dira.
// Iznos je kotizacija u trenutku evidentiranja.
const PAY = "UPDATE registrations SET status = 'spreman', paid_at = datetime('now'), paid_amount = (SELECT fee FROM distances d WHERE d.id = registrations.distance_id) WHERE paid_at IS NULL AND id";
const UNPAY = "UPDATE registrations SET status = 'prijavljen', paid_at = NULL, paid_amount = NULL WHERE paid_at IS NOT NULL AND id";

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  const fd = await request.formData();
  const back = safeBack(str(fd, 'back', 300));
  if (!db) return redirect(back, 303);
  const action = str(fd, 'action', 10);

  // Grupne radnje nad označenim prijavama
  if (action === 'bulk') {
    const ids = [...new Set(fd.getAll('ids').map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 5000);
    const op = str(fd, 'op', 10);
    if (!ids.length) return redirect(back, 303);
    // Kao JSON, jer D1 prima najviše 100 vrednosti po upitu.
    const marks = 'SELECT value FROM json_each(?)';
    const list = JSON.stringify(ids);
    if (op === 'ready') await db.prepare(`UPDATE registrations SET status = 'spreman' WHERE id IN (${marks})`).bind(list).run();
    else if (op === 'pending') await db.prepare(`UPDATE registrations SET status = 'prijavljen' WHERE id IN (${marks})`).bind(list).run();
    else if (op === 'paid') await db.prepare(`${PAY} IN (${marks})`).bind(list).run();
    else if (op === 'unpaid') await db.prepare(`${UNPAY} IN (${marks})`).bind(list).run();
    else if (op === 'delete') await db.prepare(`DELETE FROM registrations WHERE id IN (${marks})`).bind(list).run();
    return redirect(back, 303);
  }

  const id = int(fd, 'id');
  if (id == null) return redirect(back, 303);

  if (action === 'bibswap' || action === 'bibmove') {
    const target = int(fd, 'bib');
    const mine: any = await db.prepare('SELECT distance_id, bib FROM registrations WHERE id = ?').bind(id).first();
    if (!mine || target == null || target < 0) return redirect(`/dashboard/prijava/${id}?err=invalid`, 303);
    const holder: any = await db
      .prepare('SELECT id FROM registrations WHERE distance_id = ? AND bib = ? AND id <> ?')
      .bind(mine.distance_id, target, id)
      .first();
    if (!holder) {
      await db.prepare('UPDATE registrations SET bib = ? WHERE id = ?').bind(target, id).run();
    } else if (action === 'bibswap') {
      // Zamena: drugi takmičar dobija broj koji je ovaj imao (ili prvi slobodan, ako ga nije imao).
      await db.batch([
        db.prepare('UPDATE registrations SET bib = NULL WHERE id = ?').bind(id),
        db.prepare('UPDATE registrations SET bib = ? WHERE id = ?').bind(mine.bib, holder.id),
        db.prepare('UPDATE registrations SET bib = ? WHERE id = ?').bind(target, id),
      ]);
      if (mine.bib == null) await assignBib(db, holder.id, mine.distance_id);
    } else {
      // Drugom takmičaru se dodeljuje prvi slobodan broj.
      await db.batch([
        db.prepare('UPDATE registrations SET bib = NULL WHERE id = ?').bind(holder.id),
        db.prepare('UPDATE registrations SET bib = ? WHERE id = ?').bind(target, id),
      ]);
      await assignBib(db, holder.id, mine.distance_id);
    }
    return redirect(`/dashboard/prijava/${id}?msg=saved`, 303);
  }

  if (action === 'toggle') {
    await db
      .prepare("UPDATE registrations SET status = CASE status WHEN 'spreman' THEN 'prijavljen' ELSE 'spreman' END WHERE id = ?")
      .bind(id)
      .run();
  } else if (action === 'pay') {
    await db.prepare(`${str(fd, 'to', 1) === '1' ? PAY : UNPAY} = ?`).bind(id).run();
  } else if (action === 'delete') {
    await db.prepare('DELETE FROM registrations WHERE id = ?').bind(id).run();
  } else if (action === 'save') {
    // Izmena podataka jedne prijave
    const edit = (q: string) => redirect(`/dashboard/prijava/${id}?${q}`, 303);
    const firstName = str(fd, 'first_name', 60);
    const lastName = str(fd, 'last_name', 60);
    const phone = str(fd, 'phone', 25);
    const gender = str(fd, 'gender', 1);
    const age = int(fd, 'age');
    const distanceId = int(fd, 'distance_id');
    const status = str(fd, 'status', 10) === 'spreman' ? 'spreman' : 'prijavljen';
    if (!firstName || !lastName || (gender !== 'M' && gender !== 'Z') || distanceId == null) return edit('err=invalid');
    if (age == null || age < 3 || age > 99) return edit('err=age');
    if (!/^\+?[0-9][0-9 /().-]{5,23}$/.test(phone)) return edit('err=phone');
    const dist = await db.prepare('SELECT id, name FROM distances WHERE id = ?').bind(distanceId).first();
    if (!dist) return edit('err=distance');
    const cat = await db
      .prepare('SELECT name FROM categories WHERE age_from <= ? AND age_to >= ? ORDER BY age_from LIMIT 1')
      .bind(age, age)
      .first();

    const cur: any = await db.prepare('SELECT distance_id, bib, shirt FROM registrations WHERE id = ?').bind(id).first();
    if (!cur) return edit('err=invalid');
    const moved = cur.distance_id !== dist.id; // druga trka = novi broj iz te trke

    // Veličina majice: sa liste, prazna, ili zatečena (i kad je u međuvremenu sklonjena sa liste).
    let shirt: string | null = cur.shirt;
    if (fd.has('shirt')) {
      shirt = str(fd, 'shirt', 20) || null;
      if (shirt && shirt !== cur.shirt && !(await shirtSizes(db)).includes(shirt)) return edit('err=shirt');
    }

    // Startni broj: prazno polje = bez broja (broj se oslobađa za sledeću prijavu).
    const bibRaw = str(fd, 'bib', 7);
    let bib: number | null = cur.bib;
    if (!moved) {
      if (bibRaw === '') bib = null;
      else if (/^\d{1,7}$/.test(bibRaw)) bib = Number(bibRaw);
      else return edit('err=bib');
    }
    let conflict = false;
    if (!moved && bib != null && bib !== cur.bib) {
      const holder = await db.prepare('SELECT id FROM registrations WHERE distance_id = ? AND bib = ? AND id <> ?').bind(dist.id, bib, id).first();
      if (holder) {
        conflict = true;
        bib = cur.bib; // ostali podaci se čuvaju, broj čeka odluku
      }
    }

    await db
      .prepare(
        'UPDATE registrations SET first_name = ?, last_name = ?, distance_id = ?, distance_name = ?, age = ?, gender = ?, phone = ?, category = ?, shirt = ?, status = ?, bib = ? WHERE id = ?',
      )
      .bind(firstName, lastName, dist.id, dist.name, age, gender, phone, cat?.name ?? null, shirt, status, moved ? null : bib, id)
      .run();
    if (moved) await assignBib(db, id, dist.id);
    const paid = str(fd, 'paid', 1);
    if (paid) await db.prepare(`${paid === '1' ? PAY : UNPAY} = ?`).bind(id).run();
    if (conflict) return edit(`conflict=${bibRaw}`);
    return redirect('/dashboard?msg=saved', 303);
  }
  return redirect(back, 303);
};

import type { APIRoute } from 'astro';
import { int, safeBack, str } from '../../../lib/util';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  const fd = await request.formData();
  const back = safeBack(str(fd, 'back', 300));
  if (!db) return redirect(back, 303);
  const action = str(fd, 'action', 10);

  // Grupne radnje nad označenim prijavama
  if (action === 'bulk') {
    const ids = [...new Set(fd.getAll('ids').map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 500);
    const op = str(fd, 'op', 10);
    if (!ids.length) return redirect(back, 303);
    const marks = ids.map(() => '?').join(',');
    if (op === 'ready') await db.prepare(`UPDATE registrations SET status = 'spreman' WHERE id IN (${marks})`).bind(...ids).run();
    else if (op === 'pending') await db.prepare(`UPDATE registrations SET status = 'prijavljen' WHERE id IN (${marks})`).bind(...ids).run();
    else if (op === 'delete') await db.prepare(`DELETE FROM registrations WHERE id IN (${marks})`).bind(...ids).run();
    return redirect(back, 303);
  }

  const id = int(fd, 'id');
  if (id == null) return redirect(back, 303);

  if (action === 'toggle') {
    await db
      .prepare("UPDATE registrations SET status = CASE status WHEN 'spreman' THEN 'prijavljen' ELSE 'spreman' END WHERE id = ?")
      .bind(id)
      .run();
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
    await db
      .prepare(
        'UPDATE registrations SET first_name = ?, last_name = ?, distance_id = ?, distance_name = ?, age = ?, gender = ?, phone = ?, category = ?, status = ? WHERE id = ?',
      )
      .bind(firstName, lastName, dist.id, dist.name, age, gender, phone, cat?.name ?? null, status, id)
      .run();
    return redirect('/dashboard?msg=saved', 303);
  }
  return redirect(back, 303);
};

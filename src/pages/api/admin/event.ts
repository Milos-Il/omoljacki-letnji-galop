import type { APIRoute } from 'astro';
import { str } from '../../../lib/util';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  if (!db) return redirect('/dashboard/trka?err=db', 303);

  const fd = await request.formData();
  const name = str(fd, 'name', 100);
  const rawDate = str(fd, 'race_date', 16);
  const open = str(fd, 'registration_open', 3) === 'on' ? 1 : 0;

  if (!name) return redirect('/dashboard/trka?err=invalid', 303);
  if (rawDate && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(rawDate)) return redirect('/dashboard/trka?err=invalid', 303);

  await db
    .prepare('UPDATE event SET name = ?, race_date = ?, registration_open = ? WHERE id = 1')
    .bind(name, rawDate || null, open)
    .run();
  return redirect('/dashboard/trka?msg=saved', 303);
};

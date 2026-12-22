import type { APIRoute } from 'astro';
import { int, safeBack, str } from '../../../lib/util';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  const fd = await request.formData();
  const back = safeBack(str(fd, 'back', 300));
  if (!db) return redirect(back, 303);

  const id = int(fd, 'id');
  const action = str(fd, 'action', 10);
  if (id == null) return redirect(back, 303);

  if (action === 'toggle') {
    await db
      .prepare("UPDATE registrations SET status = CASE status WHEN 'spreman' THEN 'prijavljen' ELSE 'spreman' END WHERE id = ?")
      .bind(id)
      .run();
  } else if (action === 'delete') {
    await db.prepare('DELETE FROM registrations WHERE id = ?').bind(id).run();
  }
  return redirect(back, 303);
};

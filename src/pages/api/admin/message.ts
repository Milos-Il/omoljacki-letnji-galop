import type { APIRoute } from 'astro';
import { int, str } from '../../../lib/util';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  const fd = await request.formData();
  const id = int(fd, 'id');
  const action = str(fd, 'action', 10);

  if (db && id != null) {
    if (action === 'read') await db.prepare('UPDATE messages SET is_read = 1 WHERE id = ?').bind(id).run();
    if (action === 'unread') await db.prepare('UPDATE messages SET is_read = 0 WHERE id = ?').bind(id).run();
    if (action === 'delete') await db.prepare('DELETE FROM messages WHERE id = ?').bind(id).run();
  }
  return redirect('/dashboard/poruke', 303);
};

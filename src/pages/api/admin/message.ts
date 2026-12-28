import type { APIRoute } from 'astro';
import { CHANGED, log, panel } from '../../../lib/activity';
import { int, str } from '../../../lib/util';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  const fd = await request.formData();
  const id = int(fd, 'id');
  const action = str(fd, 'action', 10);

  if (db && id != null) {
    if (action === 'read') await db.prepare('UPDATE messages SET is_read = 1 WHERE id = ?').bind(id).run();
    // Otvaranje poruke je samo označi kao pročitanu i ne ide u istoriju.
    const m: any = action === 'read' ? null : await db.prepare('SELECT name FROM messages WHERE id = ?').bind(id).first();
    if (m && action === 'unread') await db.batch([db.prepare('UPDATE messages SET is_read = 0 WHERE id = ? AND is_read <> 0').bind(id), log(db, panel(locals), { type: 'msg.unread', person: m.name, obj: ['poruka', id] }, CHANGED)]);
    if (m && action === 'delete') await db.batch([db.prepare('DELETE FROM messages WHERE id = ?').bind(id), log(db, panel(locals), { type: 'msg.delete', person: m.name, obj: ['poruka', id] }, CHANGED)]);
  }
  return redirect('/dashboard/poruke', 303);
};

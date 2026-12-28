import type { APIRoute } from 'astro';
import { diff, log, panel, still, type Act } from '../../../lib/activity';
import { formatRaceDate, str } from '../../../lib/util';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  if (!db) return redirect('/dashboard/trka?err=db', 303);

  const fd = await request.formData();
  const name = str(fd, 'name', 100);
  const rawDate = str(fd, 'race_date', 16);
  const open = str(fd, 'registration_open', 3) === 'on' ? 1 : 0;

  if (!name) return redirect('/dashboard/trka?err=invalid', 303);
  if (rawDate && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(rawDate)) return redirect('/dashboard/trka?err=invalid', 303);

  const old: any = await db.prepare('SELECT name, race_date, registration_open FROM event WHERE id = 1').first();
  const now = { name, race_date: rawDate || null, registration_open: open };
  const keys = ['name', 'race_date', 'registration_open'], obj: Act['obj'] = ['trka', ''];
  const changes = diff(old, now, [['name', 'Naziv'], ['race_date', 'Datum i vreme starta', (v) => (v ? `${formatRaceDate(v)} u ${v.slice(11)}` : 'Nije unet')]]);
  const acts: Act[] = [
    ...(changes.length ? [{ type: 'event.edit', text: name, obj, changes } as Act] : []),
    ...(old.registration_open !== open ? [{ type: open ? 'event.open' : 'event.close', text: name, obj, changes: [{ f: 'Prijave', from: open ? 'Zatvorene' : 'Otvorene', to: open ? 'Otvorene' : 'Zatvorene' }] } as Act] : []),
  ];
  if (acts.length) {
    await db.batch([
      ...acts.map((a) => log(db, panel(locals), a, still('event', 1, old, keys))),
      db.prepare('UPDATE event SET name = ?, race_date = ?, registration_open = ? WHERE id = 1').bind(name, rawDate || null, open),
    ]);
  }
  return redirect('/dashboard/trka?msg=saved', 303);
};

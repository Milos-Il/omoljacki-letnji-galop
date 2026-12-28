import type { APIRoute } from 'astro';
import { CHANGED, diff, log, panel, still, type Act, type ActType, type Change } from '../../../lib/activity';
import { nextBib, withBib } from '../../../lib/bib';
import { shirtSizes } from '../../../lib/content';
import { fmtBib, genderLabel, int, rsd, safeBack, srPlural, statusLabel, str } from '../../../lib/util';

// Evidentiranje uplate prebacuje prijavu u „Spreman“, a poništavanje je vraća u „Prijavljen“.
// Obrnuto ne važi: „Spreman“ može i bez uplate (gosti, pokloni), i takve prijave poništavanje ne dira.
// Iznos je kotizacija u trenutku evidentiranja.
const PAY = "UPDATE registrations SET status = 'spreman', paid_at = datetime('now'), paid_amount = (SELECT fee FROM distances d WHERE d.id = registrations.distance_id) WHERE paid_at IS NULL AND id";
const UNPAY = "UPDATE registrations SET status = 'prijavljen', paid_at = NULL, paid_amount = NULL WHERE paid_at IS NOT NULL AND id";
const SELECT = 'SELECT r.*, d.bib_pad, d.fee FROM registrations r LEFT JOIN distances d ON d.id = r.distance_id WHERE r.id';

const person = (r: any) => `${r.first_name} ${r.last_name}`;
const bibText = (r: any, bib = r.bib) => (bib == null ? 'Bez broja' : fmtBib(bib, r.bib_pad));
const line = (r: any, ...more: (string | null)[]) => [r.distance_name, r.bib != null && `#${fmtBib(r.bib, r.bib_pad)}`, ...more].filter(Boolean).join(' · ');
const about = (r: any): Omit<Act, 'type'> => ({ person: person(r), text: line(r), obj: ['prijava', r.id], race: { id: r.distance_id, name: r.distance_name }, category: r.category });
const status = (from: string, to: string): Change[] => (from === to ? [] : [{ f: 'Status', from: statusLabel(from), to: statusLabel(to) }]);

/** Događaj za evidentiranu ili poništenu uplatu jedne prijave. */
const payAct = (r: any, on: boolean): Act => {
  const sum = on ? r.fee : (r.paid_amount ?? r.fee);
  return { ...about(r), type: on ? 'pay.on' : 'pay.off', text: line(r, sum == null ? null : rsd(sum)), changes: [{ f: 'Uplata', from: on ? 'Nije uplaćeno' : 'Uplaćeno', to: on ? 'Uplaćeno' : 'Nije uplaćeno' }, ...status(r.status, on ? 'spreman' : 'prijavljen')], extra: { amount: sum ?? null } };
};
/** Zajednički događaj za grupnu radnju: broj obuhvaćenih i spisak takmičara. */
const groupAct = (type: ActType, rows: any[], changes: Change[] = []): Act => {
  if (rows.length === 1) return { ...about(rows[0]), type, changes };
  const races = [...new Map(rows.map((r) => [r.distance_id, r.distance_name])).entries()];
  return {
    type, changes, n: 'changes', people: rows.map((r) => `${person(r)} · ${line(r)}`),
    text: `${rows.length} ${srPlural(rows.length, 'prijava', 'prijave', 'prijava')} · ${races.map((x) => x[1]).join(', ')}`,
    race: races.length === 1 ? { id: races[0][0], name: races[0][1] } : null, obj: ['prijave', ''], extra: { ids: rows.map((r) => r.id).slice(0, 5000) },
  };
};

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const db = (locals as any).runtime?.env?.DB;
  const fd = await request.formData();
  const back = safeBack(str(fd, 'back', 300));
  if (!db) return redirect(back, 303);
  const who = panel(locals);
  const action = str(fd, 'action', 10);

  // Grupne radnje nad označenim prijavama. Obuhvataju se samo one kod kojih se nešto stvarno menja.
  if (action === 'bulk') {
    const ids = [...new Set(fd.getAll('ids').map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 5000);
    const op = str(fd, 'op', 10);
    if (!ids.length) return redirect(back, 303);
    // Kao JSON, jer D1 prima najviše 100 vrednosti po upitu.
    const marks = 'SELECT value FROM json_each(?)', list = JSON.stringify(ids);
    const OPS: Record<string, [sql: string, type: ActType, hit: (r: any) => boolean]> = {
      ready: ["UPDATE registrations SET status = 'spreman' WHERE status <> 'spreman' AND id", 'reg.status', (r) => r.status !== 'spreman'],
      pending: ["UPDATE registrations SET status = 'prijavljen' WHERE status <> 'prijavljen' AND id", 'reg.status', (r) => r.status !== 'prijavljen'],
      paid: [PAY, 'pay.on', (r) => !r.paid_at],
      unpaid: [UNPAY, 'pay.off', (r) => !!r.paid_at],
      delete: ['DELETE FROM registrations WHERE id', 'reg.delete', () => true],
    };
    const o = OPS[op];
    if (!o) return redirect(back, 303);
    const rows = ((await db.prepare(`${SELECT} IN (${marks}) ORDER BY r.id`).bind(list).all()).results as any[]).filter(o[2]);
    if (!rows.length) return redirect(back, 303);
    const pay = op === 'paid' || op === 'unpaid';
    const changes: Change[] = o[1] === 'reg.status' ? status(op === 'ready' ? 'prijavljen' : 'spreman', op === 'ready' ? 'spreman' : 'prijavljen') : pay ? [{ f: 'Uplata', from: op === 'paid' ? 'Nije uplaćeno' : 'Uplaćeno', to: op === 'paid' ? 'Uplaćeno' : 'Nije uplaćeno' }] : [];
    await db.batch([db.prepare(`${o[0]} IN (${marks})`).bind(list), log(db, who, pay && rows.length === 1 ? payAct(rows[0], op === 'paid') : groupAct(o[1], rows, changes), CHANGED)]);
    return redirect(back, 303);
  }

  const id = int(fd, 'id');
  if (id == null) return redirect(back, 303);
  const cur: any = await db.prepare(`${SELECT} = ?`).bind(id).first();

  if (action === 'bibswap' || action === 'bibmove') {
    const target = int(fd, 'bib');
    if (!cur || target == null || target < 0) return redirect(`/dashboard/prijava/${id}?err=invalid`, 303);
    const done = redirect(`/dashboard/prijava/${id}?msg=saved`, 303);
    if (cur.bib === target) return done; // ponovljen zahtev, broj je već dodeljen
    const holder: any = await db.prepare(`${SELECT} <> ? AND r.distance_id = ? AND r.bib = ?`).bind(id, cur.distance_id, target).first();
    const set = (bib: number | null, rid: number) => db.prepare('UPDATE registrations SET bib = ? WHERE id = ?').bind(bib, rid);
    const moved = { f: `Startni broj: ${person(cur)}`, from: bibText(cur), to: bibText(cur, target), p: 1 as const };
    const act = (changes: Change[]): Act => ({ ...about({ ...cur, bib: target }), type: 'reg.bib', changes });
    const when = still('registrations', id, cur, ['bib', 'distance_id']);
    if (!holder) {
      await db.batch([log(db, who, act([{ ...moved, f: 'Startni broj', p: undefined }]), when), set(target, id)]);
      return done;
    }
    // Zamena: drugi takmičar dobija broj koji je ovaj imao. Bez zamene (ili ako ga ovaj nije imao) dobija prvi slobodan.
    const swap = action === 'bibswap' && cur.bib != null;
    await withBib(
      () => (swap ? Promise.resolve(cur.bib) : nextBib(db, cur.distance_id, id, target)),
      (bib) => db.batch([log(db, who, act([moved, { f: `Startni broj: ${person(holder)}`, from: bibText(holder), to: bibText(holder, bib), p: 1 }]), when), set(null, id), set(bib, holder.id), set(target, id)]),
    );
    return done;
  }

  if (action === 'toggle' && cur) {
    // Obrazac šalje željeni status, pa ponovljen zahtev ne vraća staro stanje.
    const want = str(fd, 'to', 10), to = want === 'spreman' || want === 'prijavljen' ? want : cur.status === 'spreman' ? 'prijavljen' : 'spreman';
    await db.batch([db.prepare('UPDATE registrations SET status = ? WHERE id = ? AND status <> ?').bind(to, id, to), log(db, who, { ...about(cur), type: 'reg.status', changes: status(cur.status, to) }, CHANGED)]);
  } else if (action === 'pay' && cur) {
    const on = str(fd, 'to', 1) === '1';
    await db.batch([db.prepare(`${on ? PAY : UNPAY} = ?`).bind(id), log(db, who, payAct(cur, on), CHANGED)]);
  } else if (action === 'delete' && cur) {
    await db.batch([db.prepare('DELETE FROM registrations WHERE id = ?').bind(id), log(db, who, { ...about(cur), type: 'reg.delete' }, CHANGED)]);
  } else if (action === 'save') {
    // Izmena podataka jedne prijave
    const edit = (q: string) => redirect(`/dashboard/prijava/${id}?${q}`, 303);
    const firstName = str(fd, 'first_name', 60);
    const lastName = str(fd, 'last_name', 60);
    const phone = str(fd, 'phone', 25);
    const gender = str(fd, 'gender', 1);
    const age = int(fd, 'age');
    const distanceId = int(fd, 'distance_id');
    let st = str(fd, 'status', 10) === 'spreman' ? 'spreman' : 'prijavljen';
    if (!firstName || !lastName || (gender !== 'M' && gender !== 'Z') || distanceId == null) return edit('err=invalid');
    if (age == null || age < 3 || age > 99) return edit('err=age');
    if (!/^\+?[0-9][0-9 /().-]{5,23}$/.test(phone)) return edit('err=phone');
    const dist = await db.prepare('SELECT id, name, fee, bib_pad FROM distances WHERE id = ?').bind(distanceId).first();
    if (!dist) return edit('err=distance');
    const cat = await db
      .prepare('SELECT name FROM categories WHERE age_from <= ? AND age_to >= ? ORDER BY age_from LIMIT 1')
      .bind(age, age)
      .first();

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

    // Uplata iz istog obrasca je poseban događaj i sama određuje status.
    const paid = str(fd, 'paid', 1);
    const pays = paid === '1' ? !cur.paid_at : paid === '0' && !!cur.paid_at;
    if (pays) st = cur.status;
    const cols = ['first_name', 'last_name', 'distance_id', 'distance_name', 'age', 'gender', 'phone', 'category', 'shirt', 'status', 'bib'];
    const save = (b: number | null) => {
      const now: any = { first_name: firstName, last_name: lastName, distance_id: dist.id, distance_name: dist.name, age, gender, phone, category: cat?.name ?? null, shirt, status: st, bib: b };
      const stmts: any[] = [];
      if (cols.some((k) => (cur[k] ?? null) !== (now[k] ?? null))) {
        const changes = [
          ...diff({ name: person(cur) }, { name: person(now) }, [['name', 'Ime i prezime', 'p']]),
          ...diff(cur, now, [['distance_name', 'Trka'], ['bib', 'Startni broj'], ['category', 'Kategorija', (v) => v ?? 'Bez kategorije'], ['status', 'Status', statusLabel], ['gender', 'Pol', genderLabel], ['age', 'Godine', 'hid'], ['phone', 'Telefon', 'hid'], ['shirt', 'Veličina majice', (v) => v ?? 'Nije uneta']]),
        ].map((c) => (c.f === 'Startni broj' ? { ...c, from: bibText(cur), to: b == null ? 'Bez broja' : fmtBib(b, dist.bib_pad) } : c));
        const type: ActType = moved ? 'reg.race' : changes.length === 1 && changes[0].f === 'Startni broj' ? 'reg.bib' : changes.length === 1 && changes[0].f === 'Status' ? 'reg.status' : 'reg.edit';
        // Usklađivanje naziva trke ili kategorije bez vidljive promene se ne beleži.
        if (changes.length) stmts.push(log(db, who, { ...about({ ...cur, ...now, bib_pad: dist.bib_pad }), type, changes }, still('registrations', id, cur, cols)));
        stmts.push(db.prepare(`UPDATE registrations SET ${cols.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`).bind(...cols.map((k) => now[k]), id));
      }
      if (pays) stmts.push(db.prepare(`${paid === '1' ? PAY : UNPAY} = ?`).bind(id), log(db, who, payAct({ ...cur, ...now, fee: dist.fee, bib_pad: dist.bib_pad }, paid === '1'), CHANGED));
      return stmts.length ? db.batch(stmts) : Promise.resolve();
    };
    if (moved) await withBib(() => nextBib(db, dist.id), save);
    else await save(bib);
    if (conflict) return edit(`conflict=${bibRaw}`);
    return redirect('/dashboard?msg=saved', 303);
  }
  return redirect(back, 303);
};

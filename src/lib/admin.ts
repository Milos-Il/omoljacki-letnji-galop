import { shirtSizes } from './content';
import { raceColor } from './palette';
import { toLocal } from './util';

/** Uplata jedne prijave: plaćeno, oslobođen (spreman bez uplate), besplatna trka ili duguje. */
export type PayState = 'paid' | 'waived' | 'free' | 'due';
export const payState = (r: { paid_at: string | null; status: string; fee: number | null }): PayState =>
  r.paid_at ? 'paid' : r.fee === 0 ? 'free' : r.status === 'spreman' ? 'waived' : 'due';
export const PAY_LABEL: Record<PayState, string> = { paid: 'Uplaćeno', waived: 'Bez uplate', free: 'Besplatno', due: 'Nije uplaćeno' };

function regFilter(p: URLSearchParams): { where: string; args: any[]; dist: number } {
  const where: string[] = [];
  const args: any[] = [];

  const q = (p.get('q') || '').trim().slice(0, 60);
  if (q) {
    where.push('(first_name LIKE ? OR last_name LIKE ? OR phone LIKE ?)');
    const l = `%${q}%`;
    args.push(l, l, l);
  }
  const dist = Number(p.get('distance'));
  if (dist) {
    where.push('distance_id = ?');
    args.push(dist);
  }
  const gender = p.get('gender');
  if (gender === 'M' || gender === 'Z') {
    where.push('gender = ?');
    args.push(gender);
  }
  const cat = (p.get('category') || '').slice(0, 40);
  if (cat) {
    where.push('category = ?');
    args.push(cat);
  }
  const status = p.get('status');
  if (status === 'prijavljen' || status === 'spreman') {
    where.push('status = ?');
    args.push(status);
  }

  const paid = p.get('paid');
  // Isto razvrstavanje kao payState(): duguje / spreman bez uplate (besplatne trke ne ulaze ni u jedno).
  if (paid === '1') where.push('paid_at IS NOT NULL');
  if (paid === '0') where.push("paid_at IS NULL AND status <> 'spreman' AND COALESCE(d.fee, 1) <> 0");
  if (paid === 'x') where.push("paid_at IS NULL AND status = 'spreman' AND COALESCE(d.fee, 1) <> 0");

  return { where: where.length ? 'WHERE ' + where.join(' AND ') : '', args, dist };
}
const FROM = 'FROM registrations r LEFT JOIN distances d ON d.id = r.distance_id';

/** Prijave sa filterima iz URL-a (isto se koristi za tabelu i za izvoz u CSV). Bez `limit` vraća sve. */
export async function listRegistrations(db: any, p: URLSearchParams, limit = -1): Promise<any[]> {
  const f = regFilter(p);
  const order = f.dist ? 'r.bib IS NULL, r.bib, r.id' : 'r.created_at DESC, r.id DESC';
  return (await db.prepare(`SELECT r.*, d.bib_pad, d.fee ${FROM} ${f.where} ORDER BY ${order} LIMIT ?`).bind(...f.args, limit).all()).results as any[];
}
export async function countRegistrations(db: any, p: URLSearchParams): Promise<number> {
  const f = regFilter(p);
  return (await db.prepare(`SELECT COUNT(*) AS n ${FROM} ${f.where}`).bind(...f.args).first())?.n ?? 0;
}

const ago = (utc: string) => {
  const m = Math.max(0, Math.floor((Date.now() - new Date(utc.replace(' ', 'T') + 'Z').getTime()) / 60000));
  if (m < 1) return 'upravo sada';
  if (m < 60) return `pre ${m} min`;
  if (m < 1440) return `pre ${Math.floor(m / 60)} h`;
  const d = Math.floor(m / 1440);
  return `pre ${d} ${d % 10 === 1 && d % 100 !== 11 ? 'dan' : 'dana'}`;
};

export type Activity = { kind: 'reg' | 'pay' | 'msg'; at: string; text: string; href: string; ago: string };

/** Poslednje prijave, uplate i poruke za zvonce. */
export async function getActivity(db: any, limit = 8): Promise<Activity[]> {
  const res = await db.batch([
    db.prepare("SELECT 'reg' AS kind, id, created_at AS at, first_name || ' ' || last_name || ' (' || distance_name || ')' AS text FROM registrations ORDER BY id DESC LIMIT ?").bind(limit),
    db.prepare("SELECT 'pay' AS kind, id, paid_at AS at, first_name || ' ' || last_name AS text FROM registrations WHERE paid_at IS NOT NULL ORDER BY paid_at DESC LIMIT ?").bind(limit),
    db.prepare("SELECT 'msg' AS kind, id, created_at AS at, name AS text FROM messages ORDER BY id DESC LIMIT ?").bind(limit),
  ]);
  return res
    .flatMap((r: any) => r.results)
    .sort((a: any, b: any) => (a.at < b.at ? 1 : -1))
    .slice(0, limit)
    .map((a: any) => ({ kind: a.kind, at: a.at, text: a.text, ago: ago(a.at), href: a.kind === 'msg' ? `/dashboard/poruke#p${a.id}` : `/dashboard/prijava/${a.id}` }));
}

/** Svi podaci za Pregled prijava. Sve se računa iz stvarnih prijava, ništa nije unapred upisano. */
export async function getOverview(db: any) {
  const regs = (await db.prepare('SELECT first_name, last_name, distance_id, distance_name, gender, status, shirt, created_at, paid_at, paid_amount FROM registrations').all()).results as any[];
  const dists = (await db.prepare('SELECT id, name, fee FROM distances ORDER BY sort, id').all()).results as any[];
  const ev = await db.prepare('SELECT race_date FROM event WHERE id = 1').first();
  const sizes = await shirtSizes(db);

  const races = dists.map((d, i) => {
    const mine = regs.filter((r) => r.distance_id === d.id);
    return { name: d.name as string, color: raceColor(i), total: mine.length, ready: mine.filter((r) => r.status === 'spreman').length };
  });

  const days: Record<string, number> = {};
  for (const r of regs) {
    const day = toLocal(r.created_at).slice(0, 10);
    if (day) days[day] = (days[day] ?? 0) + 1;
  }

  // Veličine redom sa liste, pa zatečene koje više nisu na listi.
  const count = (s: string) => regs.filter((r) => r.shirt === s).length;
  const old = [...new Set(regs.map((r) => r.shirt).filter((s) => s && !sizes.includes(s)))] as string[];
  const shirts = [...sizes, ...old].map((size) => ({ size, n: count(size) }));

  const fee = new Map(dists.map((d) => [d.id, d.fee as number | null]));
  const paid = regs.filter((r) => r.paid_at);
  const by = (s: PayState) => regs.filter((r) => payState({ ...r, fee: fee.get(r.distance_id) ?? null }) === s);
  const unpaid = by('due');
  const waived = by('waived'); // ne ulaze ni u uplaćeno ni u očekivano
  const sum = (a: any[]) => a.reduce((s, r) => s + (fee.get(r.distance_id) ?? 0), 0);
  const name = (r: any) => `${r.first_name} ${r.last_name}`;
  const activity = [
    ...regs.map((r) => ({ kind: 'reg' as const, at: r.created_at as string, text: `${name(r)} (${r.distance_name})` })),
    ...paid.map((r) => ({ kind: 'pay' as const, at: r.paid_at as string, text: name(r) })),
  ]
    .sort((a, b) => (a.at < b.at ? 1 : -1))
    .slice(0, 5)
    .map((a) => ({ ...a, ago: ago(a.at) }));

  return {
    total: regs.length,
    ready: regs.filter((r) => r.status === 'spreman').length,
    male: regs.filter((r) => r.gender === 'M').length,
    races,
    days,
    today: toLocal(new Date().toISOString().slice(0, 19)).slice(0, 10),
    shirts,
    noShirt: regs.filter((r) => !r.shirt).length,
    raceDate: (ev?.race_date ?? null) as string | null,
    activity,
    money: {
      paid: paid.reduce((s, r) => s + (r.paid_amount ?? fee.get(r.distance_id) ?? 0), 0),
      expected: sum(unpaid),
      unpaid: unpaid.length,
      waived: waived.length,
      waivedSum: sum(waived),
      noFee: dists.filter((d) => d.fee == null).map((d) => d.name as string),
    },
  };
}

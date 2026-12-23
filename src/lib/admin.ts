/** Prijave sa filterima iz URL-a (isto se koristi za tabelu i za izvoz u CSV). */
export async function listRegistrations(db: any, p: URLSearchParams): Promise<any[]> {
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

  const sql = `SELECT r.*, d.bib_pad FROM registrations r LEFT JOIN distances d ON d.id = r.distance_id ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ${dist ? 'ORDER BY r.bib IS NULL, r.bib, r.id' : 'ORDER BY r.created_at DESC, r.id DESC'}`;
  const res = await db.prepare(sql).bind(...args).all();
  return res.results as any[];
}

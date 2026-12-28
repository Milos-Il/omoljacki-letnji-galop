// Rezervna kopija baze kao SQL fajl, u delovima (velike slike ne staju u jedan zahtev). Vraća se sa: wrangler d1 execute --file.
const SKIP = new Set(['settings', 'admin_users', 'login_attempts', 'form_hits', 'notif_read']); // ključ sesija, lozinke, brojači i pročitanost ne izlaze iz baze
const BIG: Record<string, number> = { photos: 3, site_images: 3, routes: 5 };
const PIECE = 20000; // D1 prima najviše 100 KB po naredbi, pa se dug tekst upisuje u nastavcima

const id = (s: string) => `"${s.replace(/"/g, '""')}"`;
const lit = (v: unknown) => (v == null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
function pieces(s: string): string[] {
  const out = [];
  for (let i = 0; i < s.length; ) {
    let e = Math.min(s.length, i + PIECE);
    if (e < s.length && /[\ud800-\udbff]/.test(s[e - 1])) e--;
    out.push(s.slice(i, e)); i = e;
  }
  return out;
}

/** Jedan deo kopije. at = 'redni broj tabele:poslednji red'. next je prazno kad je gotovo. */
export async function dumpPart(db: any, at: string, photos: boolean): Promise<{ sql: string; next: string; table: string }> {
  const m = /^(\d{1,3}):(\d{1,15})$/.exec(at || '0:0');
  if (!m) throw new Error('bad position');
  const i = Number(m[1]), after = Number(m[2]);
  const all = (await db.prepare("SELECT type, name, tbl_name, sql FROM sqlite_master WHERE sql IS NOT NULL ORDER BY type = 'index', name").all()).results as { type: string; name: string; tbl_name: string; sql: string }[];
  const keep = (n: string) => /^(?!sqlite_|_cf_|d1_)/.test(n) && !SKIP.has(n) && (photos || (n !== 'photos' && n !== 'photo_races'));
  const tables = all.filter((t) => t.type === 'table' && keep(t.name)), t = tables[i];
  if (!t) {
    const ix = all.filter((x) => x.type === 'index' && keep(x.tbl_name)).map((x) => `${x.sql.replace(/^CREATE (UNIQUE )?INDEX (IF NOT EXISTS )?/i, 'CREATE $1INDEX IF NOT EXISTS ')};`);
    return { sql: `${ix.join('\n')}\n-- KRAJ REZERVNE KOPIJE\n`, next: '', table: '' };
  }
  const size = BIG[t.name] ?? 500;
  const rows = (await db.prepare(`SELECT rowid AS _r, * FROM ${id(t.name)} WHERE rowid > ? ORDER BY rowid LIMIT ${size}`).bind(after).all()).results as Record<string, unknown>[];
  const out: string[] = [];
  if (i === 0 && !after) out.push(`-- Omoljački letnji galop, rezervna kopija baze, ${new Date().toISOString()}`, `-- ${photos ? 'Sa fotografijama galerije.' : 'Bez fotografija galerije.'} Ne sadrži korisnike panela i lozinke.`, '-- PAŽNJA: vraćanje briše trenutne podatke u navedenim tabelama. Sadrži lične podatke, čuvaj na sigurnom.');
  if (!after) out.push('', `${t.sql.replace(/^CREATE TABLE (IF NOT EXISTS )?/i, 'CREATE TABLE IF NOT EXISTS ')};`, `DELETE FROM ${id(t.name)};`);
  for (const { _r, ...row } of rows) {
    const cols = Object.keys(row), more: string[] = [];
    const vals = cols.map((c) => {
      const v = row[c];
      if (typeof v !== 'string' || v.length <= PIECE) return lit(v);
      const [first, ...rest] = pieces(v);
      rest.forEach((p) => more.push(`UPDATE ${id(t.name)} SET ${id(c)} = ${id(c)} || ${lit(p)} WHERE rowid = ${_r};`));
      return lit(first);
    });
    out.push(`INSERT INTO ${id(t.name)} (rowid, ${cols.map(id).join(', ')}) VALUES (${_r}, ${vals.join(', ')});`, ...more);
  }
  const next = rows.length < size ? `${i + 1}:0` : `${i}:${rows[rows.length - 1]._r}`;
  return { sql: `${out.join('\n')}\n`, next, table: t.name };
}

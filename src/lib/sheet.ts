// Čitanje .xlsx i .csv fajla u pregledaču, bez biblioteke. Fajl se ne šalje na server, šalju se samo provereni redovi.
export type Sheet = { name: string; rows: string[][] };
export const MAX_ROWS = 5000;

export async function readFile(f: File): Promise<Sheet[]> {
  if (f.size > 10 * 1024 * 1024) throw new Error('Fajl je veći od 10 MB.');
  const buf = new Uint8Array(await f.arrayBuffer());
  if (buf[0] === 0x50 && buf[1] === 0x4b) return readXlsx(buf);
  if (buf[0] === 0xd0 && buf[1] === 0xcf) throw new Error('Ovo je stari Excel format (.xls) ili fajl sa lozinkom. Otvori ga i sačuvaj kao .xlsx ili CSV.');
  if (/\.xlsx$/i.test(f.name)) throw new Error('Excel fajl je oštećen.');
  return [{ name: '', rows: parseCsv(decode(buf)) }];
}

function decode(b: Uint8Array): string {
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1250').decode(b); } // stariji Excel
}

export function parseCsv(text: string): string[][] {
  let t = text.replace(/^\ufeff/, ''), sep = '';
  const hint = /^sep=(.)\r?\n/i.exec(t);
  if (hint) { sep = hint[1]; t = t.slice(hint[0].length); }
  if (!sep) {
    const head = t.split(/\r?\n/).slice(0, 5).join('\n').replace(/"[^"]*"/g, '');
    sep = [';', '\t', ','].map((c) => [c, head.split(c).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  }
  const rows: string[][] = [];
  let row: string[] = [], cell = '', q = false;
  const end = () => { row.push(cell.replace(/^'(?=[=+\-@])/, '').trim()); cell = ''; };
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"' && !cell.trim()) { q = true; cell = ''; }
    else if (c === sep) end();
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; end(); rows.push(row); row = []; }
    else cell += c;
  }
  if (cell || row.length) { end(); rows.push(row); }
  return rows;
}

async function unzip(b: Uint8Array): Promise<(name: string) => Promise<string | null>> {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let e = b.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Excel fajl je oštećen.');
  const files = new Map<string, { at: number; size: number; how: number }>();
  for (let i = 0, p = v.getUint32(e + 16, true); i < v.getUint16(e + 10, true) && v.getUint32(p, true) === 0x02014b50; i++) {
    const n = v.getUint16(p + 28, true);
    files.set(new TextDecoder().decode(b.subarray(p + 46, p + 46 + n)).replace(/^\//, ''), { how: v.getUint16(p + 10, true), size: v.getUint32(p + 20, true), at: v.getUint32(p + 42, true) });
    p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return async (name) => {
    const f = files.get(name);
    if (!f) return null;
    const from = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true);
    const part = b.slice(from, from + f.size);
    if (f.how === 0) return new TextDecoder().decode(part);
    const r = new Blob([part]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    const dec = new TextDecoder();
    let out = '', size = 0;
    for (;;) {
      const { done, value } = await r.read();
      if (done) return out + dec.decode();
      if ((size += value.length) > 80e6) { await r.cancel(); throw new Error('Tabela je prevelika.'); }
      out += dec.decode(value, { stream: true });
    }
  };
}

async function readXlsx(buf: Uint8Array): Promise<Sheet[]> {
  const get = await unzip(buf);
  const xml = async (n: string) => { const s = await get(n); return s == null ? null : new DOMParser().parseFromString(s, 'application/xml'); };
  const all = (d: Document | Element | null, t: string) => (d ? [...d.getElementsByTagNameNS('*', t)] : []);
  const book = await xml('xl/workbook.xml');
  if (!book) throw new Error('Ovo nije Excel tabela.');
  const rels = new Map(all(await xml('xl/_rels/workbook.xml.rels'), 'Relationship').map((r) => [r.getAttribute('Id'), r.getAttribute('Target') ?? '']));
  // Tekst bez fonetskih oznaka (rPh)
  const text = (el: Element) => all(el, 't').filter((t) => (t.parentNode as Element).localName !== 'rPh').map((t) => t.textContent).join('');
  const shared = all(await xml('xl/sharedStrings.xml'), 'si').map(text);
  const styles = await xml('xl/styles.xml');
  const codes = new Map(all(styles, 'numFmt').map((n) => [Number(n.getAttribute('numFmtId')), n.getAttribute('formatCode') ?? '']));
  const xfs = all(all(styles, 'cellXfs')[0] ?? null, 'xf').map((x) => Number(x.getAttribute('numFmtId') ?? 0));
  const out: Sheet[] = [];
  for (const s of all(book, 'sheet')) {
    if (s.getAttribute('state') && s.getAttribute('state') !== 'visible') continue;
    const id = [...s.attributes].find((a) => a.localName === 'id')?.value ?? '';
    const target = rels.get(id) ?? '';
    const doc = await xml(target.startsWith('/') ? target.slice(1) : `xl/${target}`);
    if (!doc) continue;
    const rows: string[][] = [];
    all(doc, 'row').forEach((r, i) => {
      const at = Number(r.getAttribute('r') ?? i + 1) - 1;
      if (at > MAX_ROWS + 100) return;
      const row: string[] = [];
      all(r, 'c').forEach((c, k) => {
        const ref = /^[A-Z]+/.exec(c.getAttribute('r') ?? '')?.[0];
        const col = ref ? [...ref].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1 : k;
        if (col > 60) return;
        const t = c.getAttribute('t'), v = all(c, 'v')[0]?.textContent ?? '';
        row[col] = (t === 's' ? (shared[Number(v)] ?? '') : t === 'inlineStr' ? text(c) : t === 'str' || t === 'e' || t === 'b' ? v : number(v, xfs[Number(c.getAttribute('s') ?? 0)] ?? 0, codes)).trim();
      });
      rows[at] = Array.from(row, (x) => x ?? '');
    });
    out.push({ name: s.getAttribute('name') ?? '', rows: Array.from(rows, (r) => r ?? []) });
  }
  return out.filter((s) => s.rows.some((r) => r.some(Boolean)));
}

/** Broj onako kako ga Excel prikazuje: vreme je u fajlu deo dana (0,01256 = 0:18:05). */
export function number(v: string, fmt: number, codes: Map<number, string>): string {
  const n = Number(v);
  if (v === '' || Number.isNaN(n)) return v;
  const code = (codes.get(fmt) ?? ({ 18: 'h:mm', 19: 'h:mm:ss', 20: 'h:mm', 21: 'h:mm:ss', 22: 'd h:mm', 45: 'mm:ss', 46: '[h]:mm:ss', 47: 'mm:ss.0' } as Record<number, string>)[fmt] ?? '').replace(/"[^"]*"|\\./g, '').toLowerCase();
  const isTime = /h|s/.test(code.replace(/\[(?!h|m|s)[^\]]*\]/g, ''));
  if (!isTime) return String(n);
  const ms = Math.round((/[dy]/.test(code) ? n % 1 : n) * 864e5), p = (x: number) => String(x).padStart(2, '0');
  const h = Math.floor(ms / 36e5), m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1000) % 60, f = ms % 1000;
  // Bez sekundi u prikazu (18:05) prepisuje se tačno to što piše: u rezultatima su to minuti i sekunde.
  if (!/s/.test(code)) return `${h}:${p(m)}`;
  return `${h}:${p(m)}:${p(s)}${f ? `.${String(f).padStart(3, '0').replace(/0+$/, '')}` : ''}`;
}

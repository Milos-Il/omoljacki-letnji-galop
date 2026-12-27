// NBS IPS QR kod za uplatu kotizacije. Pravi se za svakog trkača od trenutnih podataka iz panela, pa ne može da zastari.
// Pravila: ips.nbs.rs/PDF/pdfPreporukeValidacijaLat.pdf (račun 18 cifara, slova latinična, naziv do 70, svrha do 35, poziv do 25 znakova).
import { encode } from 'uqr';

const CYR: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'đ', е: 'e', ж: 'ž', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o',
  п: 'p', р: 'r', с: 's', т: 't', ћ: 'ć', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'č', џ: 'dž', ш: 'š',
};
/** Tekst kakav banke primaju: ćirilica u latinicu, bez znakova van dozvoljenog skupa. */
export function plain(s: string): string {
  return [...s.normalize('NFC')]
    .map((ch) => {
      const low = ch.toLowerCase();
      if (CYR[low]) return ch === low ? CYR[low] : CYR[low][0].toUpperCase() + CYR[low].slice(1);
      if (/[a-zčćšžđ0-9]/i.test(ch)) return ch;
      if (/[–—]/.test(ch)) return '-';
      return /^[ ().,:;/+'?!-]$/.test(ch) ? ch : ch.normalize('NFD').replace(/[^a-z]/gi, '') || ' ';
    })
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}

const mod97 = (s: string) => [...s].reduce((r, ch) => (/\d/.test(ch) ? r * 10 + Number(ch) : r * 100 + ch.charCodeAt(0) - 55) % 97, 0);

/** '165-55-74' -> '165000000000005574'; prazno ako račun nije ispravan (dužina ili kontrolni broj). */
export function account(v: string): string {
  const s = v.replace(/\s/g, '');
  const m = /^(\d{3})-(\d{1,13})-(\d{2})$/.exec(s);
  const d = m ? m[1] + m[2].padStart(13, '0') + m[3] : /^\d{18}$/.test(s) ? s : '';
  return d && Number(d) > 0 && mod97(d) === 1 ? d : '';
}

/** Model i poziv na broj za ovog trkača. {broj} je startni broj; uz model 97 kontrolni broj se tada računa sam. */
export function reference(model: string, ref: string, bib?: string | null): { model: string; ref: string } | null {
  if (!ref.trim() || (ref.includes('{broj}') && !bib)) return null;
  const m = model.trim();
  let r = plain(ref.replaceAll('{broj}', bib ?? '')).toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (m === '97') {
    r = r.replace(/-/g, '');
    if (ref.includes('{broj}')) r = String(98 - mod97(`${r}00`)).padStart(2, '0') + r;
  }
  return r ? { model: m, ref: r } : null;
}

export type PaySetup = { recipient: string; account: string; code: string; model: string; ref: string };

/** Šta nedostaje da bi se kod prikazao (za panel). Prazan spisak = sve je spremno. */
export function ipsIssues(p: PaySetup): string[] {
  const out: string[] = [];
  if (!plain(p.recipient)) out.push('Upiši primaoca uplate.');
  if (!p.account.trim()) out.push('Upiši broj računa.');
  else if (!account(p.account)) out.push('Broj računa nije ispravan. Treba oblik 123-1234567890123-12 (ili svih 18 cifara) sa tačnim kontrolnim brojem.');
  if (!/^[12]\d\d$/.test(p.code.trim())) out.push(p.code.trim() ? 'Šifra plaćanja mora imati tri cifre i počinjati sa 1 ili 2.' : 'Upiši šifru plaćanja (tri cifre).');
  const model = p.model.trim();
  if (model && !/^\d\d$/.test(model)) out.push('Model mora imati dve cifre ili biti prazan.');
  if (model && !p.ref.trim()) out.push('Uz model upiši i poziv na broj, ili isprazni model.');
  const r = reference(model, p.ref, '1234567');
  if (r && r.ref.length > 23) out.push('Poziv na broj je predugačak (najviše 23 znaka).');
  if (r && model === '97' && !p.ref.includes('{broj}') && mod97(r.ref.slice(2) + r.ref.slice(0, 2)) !== 1) out.push('Poziv na broj ne odgovara modelu 97 (kontrolni broj nije tačan).');
  return out;
}

/** Sadržaj koda, ili prazno ako podaci nisu potpuni. Predugačka svrha se skraćuje tako da ostanu ime i trka. */
export function ipsText(p: PaySetup, amount: number, purpose: string, who: { name: string; race: string; bib?: string | null }): string {
  if (!(amount > 0) || ipsIssues(p).length) return '';
  const race = plain(who.race), name = plain(who.name);
  let s = plain(purpose);
  if (s.length > 35) s = `${name}, ${race}`;
  if (s.length > 35) s = `${name.slice(0, Math.max(10, 33 - race.length)).trim()}, ${race}`.slice(0, 35).trim();
  const ref = reference(p.model, p.ref, who.bib);
  return [
    'K:PR', 'V:01', 'C:1', `R:${account(p.account)}`, `N:${plain(p.recipient).slice(0, 70).trim()}`, `I:RSD${amount},00`, `SF:${p.code.trim()}`,
    s && `S:${s}`, ref && `RO:${ref.model || '00'}${ref.ref}`,
  ].filter(Boolean).join('|');
}

/** Kod kao SVG putanja, sa belom ivicom od 4 polja koju čitači zahtevaju. */
export function qrPath(text: string): { size: number; d: string } {
  const { data, size } = encode(text, { ecc: 'M', border: 4, maxVersion: 13 });
  let d = '';
  data.forEach((row, y) => {
    for (let x = 0; x < size; x++) {
      if (!row[x]) continue;
      let w = 1;
      while (row[x + w]) w++;
      d += `M${x} ${y}h${w}v1h-${w}z`;
      x += w;
    }
  });
  return { size, d };
}

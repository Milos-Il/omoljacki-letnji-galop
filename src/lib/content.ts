import { fieldByKey } from '../data/fields';
import { SMALL, VERSIONS, readVersions } from './images';

export type Content = {
  c: (key: string) => string; // tekst (izmenjen ili podrazumevan)
  img: (key: string) => string; // putanja slike (izmenjena ili podrazumevana)
  srcset: (url: string) => string | undefined; // mala i velika verzija slike iz panela, ako postoje obe
  lst: (key: string) => Record<string, string>[]; // lista stavki
};

export async function loadContent(db: any): Promise<Content> {
  const text: Record<string, string> = {};
  let imgs: Record<string, string> = {};
  if (db) {
    try {
      for (const r of (await db.prepare('SELECT key, value FROM content').all()).results as any[]) text[r.key] = r.value;
      // Spisak slika je u istoj tabeli; samo ako ga još nema, čita se iz tabele sa slikama.
      imgs = text[VERSIONS] ? JSON.parse(text[VERSIONS]) : await readVersions(db);
    } catch (e) {
      console.error('loadContent failed', e);
    }
  }
  const lst = (key: string): Record<string, string>[] => {
    const def = fieldByKey.get(key)?.defList ?? [];
    if (text[key] == null) return def;
    try {
      const v = JSON.parse(text[key]);
      return Array.isArray(v) ? v : def;
    } catch {
      return def;
    }
  };
  const url = (key: string) => `/slika/${key}?v=${encodeURIComponent(imgs[key])}`;
  return {
    lst,
    srcset: (u) => {
      const key = /^\/slika\/([\w-]+)\?/.exec(u)?.[1];
      return key && imgs[key + SMALL] ? `${url(key + SMALL)} 1000w, ${u} 1920w` : undefined;
    },
    c: (key) => text[key] ?? fieldByKey.get(key)?.def ?? '',
    img: (key) => (imgs[key] ? url(key) : (fieldByKey.get(key)?.def ?? '')),
  };
}

/** Tekstovi sa nesačuvanim izmenama iz editora (samo za pregled). Prazno polje se ponaša isto kao pri čuvanju. */
export function withDraft(c: Content['c'], fd: FormData): Content['c'] {
  return (key) => {
    const f = fieldByKey.get(key);
    if (!f || f.type === 'image' || f.type === 'list') return c(key);
    if (f.type === 'toggle') return fd.has(`${key}__t`) ? (fd.has(key) ? '1' : '0') : c(key);
    const v = fd.get(key);
    return typeof v !== 'string' ? c(key) : v.replace(/\r\n/g, '\n').trim().slice(0, 2000) || (f.blank ? '' : f.def);
  };
}

/** Veličine majica iz Sadržaj → Prijava i uplata (za rute koje ne učitavaju ceo sadržaj). Bez praznih i duplih. */
export const cleanSizes = (rows: Record<string, string>[]): string[] => [...new Set(rows.map((r) => String(r?.size ?? '').trim().slice(0, 20)).filter(Boolean))];

export async function shirtSizes(db: any): Promise<string[]> {
  const def = fieldByKey.get('signup_shirts')?.defList ?? [];
  const row = db ? await db.prepare("SELECT value FROM content WHERE key = 'signup_shirts'").first() : null;
  if (!row) return cleanSizes(def);
  try {
    const v = JSON.parse(row.value);
    return cleanSizes(Array.isArray(v) ? v : def);
  } catch {
    return cleanSizes(def);
  }
}

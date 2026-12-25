import { fieldByKey } from '../data/fields';

export type Content = {
  c: (key: string) => string; // tekst (izmenjen ili podrazumevan)
  img: (key: string) => string; // putanja slike (izmenjena ili podrazumevana)
  lst: (key: string) => Record<string, string>[]; // lista stavki
};

export async function loadContent(db: any): Promise<Content> {
  const text: Record<string, string> = {};
  const imgs: Record<string, string> = {};
  if (db) {
    try {
      for (const r of (await db.prepare('SELECT key, value FROM content').all()).results as any[]) text[r.key] = r.value;
      for (const r of (await db.prepare('SELECT key, updated_at FROM site_images').all()).results as any[]) imgs[r.key] = r.updated_at;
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
  return {
    lst,
    c: (key) => text[key] ?? fieldByKey.get(key)?.def ?? '',
    img: (key) => (imgs[key] ? `/slika/${key}?v=${encodeURIComponent(imgs[key])}` : (fieldByKey.get(key)?.def ?? '')),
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

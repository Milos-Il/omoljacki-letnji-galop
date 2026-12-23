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

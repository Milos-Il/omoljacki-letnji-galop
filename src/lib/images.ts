// Slike sajta (tabela site_images). Verzije slika čuvaju se u jednom redu tabele content, da javne strane
// ne bi čitale tabelu sa velikim slikama pri svakom otvaranju. Mala verzija (oko 1000 px) ima ključ sa dodatkom __m.
export const VERSIONS = '_slike';
export const SMALL = '__m';

export async function readVersions(db: any): Promise<Record<string, string>> {
  const rows = (await db.prepare('SELECT key, updated_at FROM site_images').all()).results as any[];
  return Object.fromEntries(rows.map((r) => [r.key, r.updated_at]));
}

/** Posle svake izmene slika spisak se pravi iznova iz same tabele, pa ne može da ostane netačan. */
export async function saveVersions(db: any): Promise<void> {
  await db
    .prepare('INSERT INTO content (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .bind(VERSIONS, JSON.stringify(await readVersions(db)))
    .run();
}

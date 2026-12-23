// Startni brojevi: svaka trka ima početni broj, a prijavljeni dobijaju prvi slobodan broj od njega naviše.
// Broj je jedinstven unutar trke. Kada se broj obriše ili promeni, postaje slobodan za sledeću prijavu.

export async function nextBib(db: any, distanceId: number): Promise<number | null> {
  const d = await db.prepare('SELECT bib_start FROM distances WHERE id = ?').bind(distanceId).first();
  if (!d || d.bib_start == null) return null;
  const r = await db
    .prepare(
      `SELECT MIN(n) AS n FROM (
         SELECT ?1 AS n
         UNION ALL
         SELECT bib + 1 FROM registrations WHERE distance_id = ?2 AND bib >= ?1
       ) c
       WHERE n NOT IN (SELECT bib FROM registrations WHERE distance_id = ?2 AND bib IS NOT NULL)`,
    )
    .bind(d.bib_start, distanceId)
    .first();
  return r?.n ?? d.bib_start;
}

/** Dodeljuje prvi slobodan broj prijavi koja ga nema. Vraća dodeljeni broj ili null. */
export async function assignBib(db: any, regId: number, distanceId: number): Promise<number | null> {
  for (let i = 0; i < 5; i++) {
    const n = await nextBib(db, distanceId);
    if (n == null) return null;
    try {
      const res = await db.prepare('UPDATE registrations SET bib = ? WHERE id = ? AND bib IS NULL').bind(n, regId).run();
      return res?.meta?.changes ? n : null;
    } catch {
      // Neko je u međuvremenu uzeo isti broj (jedinstveni indeks), pokušaj ponovo.
    }
  }
  return null;
}

/** Svima u trci koji nemaju broj dodeljuje brojeve po redosledu prijave. */
export async function backfillBibs(db: any, distanceId: number): Promise<void> {
  const rows = (await db.prepare('SELECT id FROM registrations WHERE distance_id = ? AND bib IS NULL ORDER BY id').bind(distanceId).all())
    .results as any[];
  for (const r of rows) await assignBib(db, r.id, distanceId);
}

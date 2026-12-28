// Startni brojevi: svaka trka ima početni broj, a prijavljeni dobijaju prvi slobodan broj od njega naviše.
// Broj je jedinstven unutar trke. Kada se broj obriše ili promeni, postaje slobodan za sledeću prijavu.

/** Prvi slobodan broj u trci. free: prijava čiji se broj upravo oslobađa, take: broj koji se upravo zauzima. */
export async function nextBib(db: any, distanceId: number, free = 0, take = -1): Promise<number | null> {
  const d = await db.prepare('SELECT bib_start FROM distances WHERE id = ?').bind(distanceId).first();
  if (!d || d.bib_start == null) return null;
  const r = await db
    .prepare(
      `WITH used AS (SELECT bib FROM registrations WHERE distance_id = ?2 AND bib IS NOT NULL AND id <> ?3 UNION SELECT ?4)
       SELECT MIN(n) AS n FROM (SELECT ?1 AS n UNION ALL SELECT bib + 1 FROM used WHERE bib >= ?1) c WHERE n NOT IN (SELECT bib FROM used)`,
    )
    .bind(d.bib_start, distanceId, free, take)
    .first();
  return r?.n ?? d.bib_start;
}

/** Izvršava paket u kome se upisuje prvi slobodan broj. Ako neko u međuvremenu uzme isti broj, pokušava ponovo sa sledećim. */
export async function withBib<T>(pick: () => Promise<number | null>, run: (bib: number | null) => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) {
    const bib = i < 5 ? await pick() : null;
    try {
      return await run(bib);
    } catch (e) {
      if (bib == null || !/UNIQUE/i.test(String(e))) throw e;
    }
  }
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

/** Svima u trci koji nemaju broj dodeljuje brojeve po redosledu prijave. Vraća koliko ih je dobilo broj. */
export async function backfillBibs(db: any, distanceId: number): Promise<number> {
  const rows = (await db.prepare('SELECT id FROM registrations WHERE distance_id = ? AND bib IS NULL ORDER BY id').bind(distanceId).all())
    .results as any[];
  let n = 0;
  for (const r of rows) if ((await assignBib(db, r.id, distanceId)) != null) n++;
  return n;
}

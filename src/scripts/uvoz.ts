// Uvoz rezultata u tri koraka. Fajl se čita u pregledaču; na server idu samo redovi koji su prošli proveru, a server ih proverava ponovo.
import { checkAll, FIELDS, guess, headerRow, type Field, type Line, type Raw } from '../lib/resultrows';
import { MAX_ROWS, readFile, type Sheet } from '../lib/sheet';
import { srPlural } from '../lib/util';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const el = (tag: string, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const sync = (n: HTMLElement) => (window as any).csSync?.(n);
const race = $<HTMLSelectElement>('uv-race'), next = $<HTMLButtonElement>('uv-next');
let step = 1, sheets: Sheet[] = [], rows: string[][] = [], head = 0, map: (Field | '')[] = [], lines: Line[] = [], raws: Raw[] = [], fname = '', seq = 0;

const fail = (m: string) => { $('uv-err').textContent = m; $('uv-err').hidden = !m; };
function go(n: number) {
  step = n; fail('');
  document.querySelectorAll<HTMLElement>('[data-step]').forEach((s) => { s.hidden = Number(s.dataset.step) !== n; });
  document.querySelectorAll<HTMLElement>('.uv-steps li').forEach((l) => {
    const k = Number(l.dataset.n);
    l.className = k === n ? 'on' : k < n ? 'done' : '';
    if (k === n) l.setAttribute('aria-current', 'step'); else l.removeAttribute('aria-current');
  });
  $('uv-back').hidden = n === 1;
  next.textContent = 'Dalje'; next.disabled = false;
  $('uv').scrollIntoView({ block: 'nearest' });
}

/* Korak 1 */
async function load(f: File) {
  const my = ++seq;
  fail(''); sheets = [];
  $('uv-fn').textContent = `Čitam: ${f.name}`;
  try {
    const got = await readFile(f);
    if (my !== seq) return;
    if (!got.length || !got.some((s) => s.rows.some((r) => r.some(Boolean)))) throw new Error('Fajl je prazan.');
    sheets = got; fname = f.name;
    $('uv-fn').textContent = f.name;
    const s = $<HTMLSelectElement>('uv-sheet');
    s.replaceChildren(...got.map((x, i) => new Option(x.name || 'List', String(i))));
    $('uv-sw').hidden = got.length < 2;
    sync($('uv-sw'));
    pickSheet(0);
  } catch (e) {
    if (my !== seq) return;
    $('uv-fn').textContent = 'Izaberi fajl sa rezultatima';
    fail(e instanceof Error && /[čćšžđ]|fajl|tabela/i.test(e.message) ? e.message : 'Fajl ne može da se pročita. Sačuvaj ga ponovo kao .xlsx ili CSV.');
  }
}
function pickSheet(i: number) {
  rows = sheets[i].rows;
  head = headerRow(rows) + 1;
  map = guess(cols().map((c) => c.h));
}
/** Kolone sa nazivom i tri primera; potpuno prazne se ne prikazuju, ali zadržavaju mesto. */
function cols() {
  const w = rows.reduce((m, r) => Math.max(m, r.length), 0), data = rows.slice(head);
  return Array.from({ length: w }, (_, i) => ({ h: head ? (rows[head - 1]?.[i] ?? '') : '', ex: data.map((r) => r[i] ?? '').filter(Boolean).slice(0, 3) }));
}
$<HTMLInputElement>('uv-file').addEventListener('change', (e) => { const t = e.target as HTMLInputElement; if (t.files?.[0]) load(t.files[0]); t.value = ''; });
$('uv-pick').addEventListener('click', () => $('uv-file').click());
$('uv-sheet').addEventListener('change', (e) => pickSheet(Number((e.target as HTMLSelectElement).value)));
const drop = $('uv-drop');
['dragover', 'drop', 'dragleave'].forEach((t) => drop.addEventListener(t, (e) => {
  e.preventDefault(); drop.classList.toggle('over', t === 'dragover');
  const f = t === 'drop' && (e as DragEvent).dataTransfer?.files[0];
  if (f) load(f);
}));

/* Korak 2 */
function drawMap() {
  $<HTMLInputElement>('uv-hr').value = String(head);
  $('uv-map').replaceChildren(...cols().flatMap((c, i) => {
    if (!c.h && !c.ex.length) return [];
    const box = el('div', `f uv-col${map[i] ? '' : ' skip'}`), s = document.createElement('select'), lab = document.createElement('label');
    s.id = `uv-c${i}`; lab.htmlFor = s.id; lab.textContent = c.h || `Kolona ${i + 1}`;
    s.append(new Option('Preskoči', ''), ...Object.entries(FIELDS).map(([k, v]) => new Option(v, k)));
    s.value = map[i];
    s.addEventListener('change', () => {
      const v = s.value as Field | '';
      map = map.map((m, k) => (k === i ? v : m === v ? '' : m)); // jedan podatak samo iz jedne kolone
      drawMap(); document.querySelector<HTMLElement>(`#uv-c${i}`)?.closest('.cs')?.querySelector('button')?.focus();
    });
    box.append(lab, el('span', 'uv-ex', c.ex.join(' · ') || 'prazno'), s);
    return [box];
  }));
}
$('uv-hr').addEventListener('change', (e) => { const v = Math.max(0, Math.min(rows.length, Number((e.target as HTMLInputElement).value) || 0)); head = v; map = guess(cols().map((c) => c.h)); drawMap(); });

/* Korak 3 */
const ok = () => lines.map((l, i) => ({ l, raw: raws[i] })).filter(({ l }) => !l.errors.length && !l.dup).map(({ raw }) => raw);
function preview() {
  const data = rows.slice(head).map((r, i) => ({ n: head + i + 1, r })).filter(({ r }) => r.some(Boolean));
  const list = data.map(({ n, r }) => ({ n, raw: Object.fromEntries(map.map((f, i) => [f, r[i] ?? '']).filter(([f]) => f)) as Raw }));
  raws = list.map((x) => x.raw); lines = checkAll(list);
  const n = ok().length, err = lines.filter((l) => l.errors.length).length, dup = lines.filter((l) => l.dup).length, warn = lines.filter((l) => !l.errors.length && !l.dup && l.warns.length).length;
  const chip = (cls: string, icon: string, t: string) => { const c = el('span', `ui-badge ${cls}`); c.append(el('i', `ti ti-${icon}`), t); return c; };
  $('uv-chips').replaceChildren(
    chip('st-spreman', 'circle-check', `${n} ${srPlural(n, 'ispravan red', 'ispravna reda', 'ispravnih redova')}`),
    chip(err ? 'st-neplaceno' : '', 'alert-circle', `${err} ${srPlural(err, 'greška', 'greške', 'grešaka')}`),
    chip(dup ? 'st-prijavljen' : '', 'copy', `${dup} ${srPlural(dup, 'duplikat', 'duplikata', 'duplikata')}`),
    ...(warn ? [chip('st-prijavljen', 'alert-triangle', `${warn} za proveru`)] : []),
  );
  const skip = cols().filter((c, i) => !map[i] && (c.h || c.ex.length)).map((c, i) => c.h || `kolona ${i + 1}`);
  $('uv-info').textContent = `${race.selectedOptions[0].text} · ${fname}${skip.length ? ` · Preskočene kolone: ${skip.join(', ')}` : ''}`;
  $('uv-ob').hidden = !(err || dup || warn);
  $<HTMLInputElement>('uv-only').checked = false;
  drawRows();
  next.disabled = !n;
  next.textContent = `Uvezi ${n} ${srPlural(n, 'rezultat', 'rezultata', 'rezultata')}`;
  if (!n) fail('Nema nijednog ispravnog reda. Vrati se i proveri povezivanje kolona.');
  else if (err) fail(`${err} ${srPlural(err, 'red ima grešku i neće biti uvezen', 'reda imaju grešku i neće biti uvezena', 'redova ima grešku i neće biti uvezeno')}. Ispravi fajl pa ga učitaj ponovo, ili ih posle dodaj ručno.`);
  diff();
}
function drawRows() {
  const only = $<HTMLInputElement>('uv-only').checked;
  const list = lines.filter((l) => !only || l.errors.length || l.warns.length), cut = list.slice(0, 300);
  $('uv-rows').replaceChildren(...cut.map((l) => {
    const r = l.row, tr = el('tr', l.errors.length ? 'bad' : l.dup ? 'dup' : l.warns.length ? 'warn' : '');
    const td = (c: string, v: string | number | null) => tr.append(el('td', c, String(v || '—')));
    td('z-r', l.n); td('z-p', r.status || r.place); td('z-b', r.bib); td('z-n', r.name); td('z-c', r.category); td('z-k', r.cat_place); td('z-g', r.gender === 'Z' ? 'Ž' : r.gender); td('z-t', r.time);
    const last = el('td', 'z-v'), notes = [...l.errors, ...l.warns];
    last.append(el('i', `ti ti-${l.errors.length ? 'alert-circle' : l.dup ? 'copy' : notes.length ? 'alert-triangle' : 'check'}`), notes.join(' ') || 'U redu');
    tr.append(last);
    return tr;
  }));
  $('uv-more').textContent = list.length > cut.length ? `Prikazano prvih ${cut.length} od ${list.length} redova. Uvoze se svi ispravni.` : '';
}
$('uv-only').addEventListener('change', drawRows);

const mode = () => document.querySelector<HTMLInputElement>('[name=uv-mode]:checked')!.value;
async function send(dry: boolean) {
  const res = await fetch('/api/admin/rezultati-uvoz', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ race: Number(race.value), mode: mode(), dry, rows: ok() }) });
  if (res.status === 401) { location.href = '/dashboard/login'; throw new Error(''); }
  const j = await res.json().catch(() => ({ error: 'Nije uspelo. Pokušaj ponovo.' }));
  if (!res.ok) throw new Error(j.error);
  return j;
}
/** Poređenje sa onim što je već u nacrtu, pre upisa. */
async function diff() {
  const box = $('uv-mode'), my = ++seq;
  if (!ok().length) { box.hidden = true; return; }
  try {
    const d = await send(true);
    if (my !== seq || step !== 3) return;
    box.hidden = !d.existing;
    $('uv-diff').textContent = `U nacrtu ih je već ${d.existing}. ` + (mode() === 'replace' ? `Svi se brišu i upisuje se ${d.add} novih.` : `Novih: ${d.add}, menja se: ${d.update}, bez promene: ${d.same}, ostaje netaknuto: ${d.keep}.`) + (d.published ? ' Objavljeni rezultati ostaju na sajtu dok ne klikneš „Objavi izmene“.' : '');
  } catch (e) { if (my === seq && e instanceof Error && e.message) fail(e.message); }
}
document.querySelectorAll('[name=uv-mode]').forEach((r) => r.addEventListener('change', diff));

$('uv-back').addEventListener('click', () => { go(step - 1); if (step === 2) drawMap(); });
next.addEventListener('click', async () => {
  if (step === 1) {
    if (!race.value) return fail('Izaberi godinu i trku.');
    if (!sheets.length) return fail('Prvo izaberi fajl.');
    if (rows.length - head > MAX_ROWS) return fail(`Najviše ${MAX_ROWS} redova odjednom.`);
    go(2); drawMap();
  } else if (step === 2) {
    if (!map.includes('name')) return fail('Poveži kolonu sa imenom i prezimenom.');
    if (!map.includes('place')) return fail('Poveži kolonu sa plasmanom.');
    if (!map.includes('time')) return fail('Poveži kolonu sa zvaničnim vremenom.');
    go(3); preview();
  } else {
    if (mode() === 'replace' && !$('uv-mode').hidden && !(await (window as any).adminConfirm('Obrisati ceo postojeći nacrt ove trke i upisati samo rezultate iz fajla?', { ok: 'Zameni nacrt' }))) return;
    next.disabled = true; next.classList.add('busy');
    try { await send(false); location.href = `/dashboard/rezultati/${race.value}?msg=imported`; } catch (e) {
      next.disabled = false; next.classList.remove('busy');
      fail(e instanceof Error && e.message ? e.message : 'Nije uspelo. Proveri vezu i pokušaj ponovo.');
    }
  }
});
window.addEventListener('pageshow', (e) => { if (e.persisted) { next.disabled = false; next.classList.remove('busy'); } });

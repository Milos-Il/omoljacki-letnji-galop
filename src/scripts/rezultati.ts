// Lista rezultata jedne trke: pretraga, filteri, označavanje i prozor za izmenu. Osluškuje dokument, pa radi i posle zamene sadržaja.
import { norm } from '../lib/text';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null;
const STEP = 200;
let limit = STEP;
const f = { q: '', g: '', c: '' };

function apply() {
  const rows = document.querySelectorAll<HTMLTableRowElement>('.rzt tbody tr');
  if (!rows.length) return;
  const words = norm(f.q).split(' ').filter(Boolean);
  let hits = 0, shown = 0;
  rows.forEach((r) => {
    const ok = (!f.g || r.dataset.g === f.g) && (!f.c || r.dataset.c === f.c) && words.every((w) => r.dataset.s!.includes(w));
    if (ok) hits++;
    const on = ok && hits <= limit;
    if (on) shown++;
    r.hidden = !on;
    // Sakriven red ne sme ostati označen za brisanje.
    if (!on) r.querySelector<HTMLInputElement>('.rsel')!.checked = false;
  });
  $('rz-none')!.hidden = hits > 0;
  $('rz-more')!.hidden = shown >= hits;
  $('rz-n')!.textContent = `Prikazano ${shown} od ${hits}${hits !== rows.length ? ` (ukupno ${rows.length})` : ''}`;
  count();
}
function count() {
  const k = document.querySelectorAll('.rsel:checked').length;
  $('rz-k')!.textContent = String(k);
  $('rz-bulk')!.classList.toggle('has', k > 0);
  const vis = document.querySelectorAll('.rzt tbody tr:not([hidden])').length;
  $<HTMLInputElement>('rz-all')!.checked = k > 0 && k === vis;
}

document.addEventListener('input', (e) => { const t = e.target as HTMLInputElement; if (t.id === 'rz-q') { f.q = t.value; limit = STEP; apply(); } });
document.addEventListener('change', (e) => {
  const t = e.target as HTMLInputElement;
  if (t.id === 'rz-go') location.href = `/dashboard/rezultati/${t.value}`;
  else if (t.id === 'rz-g' || t.id === 'rz-c') { f[t.id === 'rz-g' ? 'g' : 'c'] = t.value; limit = STEP; apply(); }
  else if (t.id === 'rz-all') { document.querySelectorAll<HTMLInputElement>('.rzt tbody tr:not([hidden]) .rsel').forEach((b) => { b.checked = t.checked; }); count(); }
  else if (t.classList.contains('rsel')) count();
});
document.addEventListener('submit', (e) => {
  if ((e.target as HTMLElement).id === 'rz-bulk' && !document.querySelector('.rsel:checked')) { e.preventDefault(); (window as any).adminToast('Prvo označi bar jedan rezultat.', 'err'); }
}, true);
document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  if (t.closest('#rz-more')) { limit += STEP; apply(); return; }
  const b = t.closest('[data-open="m-rez"]');
  if (!b) return;
  const form = $<HTMLFormElement>('f-rez')!, d = JSON.parse(b.closest('tr')?.dataset.r ?? '["","","","","","","","",""]');
  ['id', 'place', 'bib', 'name', 'category', 'cat_place', 'time', 'gender', 'status'].forEach((k, i) => { (form.elements.namedItem(k) as HTMLInputElement).value = String(d[i]); });
  (form.elements.namedItem('action') as HTMLInputElement).value = d[0] ? 'save' : 'add';
  $('m-rez-t')!.textContent = d[0] ? 'Izmena rezultata' : 'Novi rezultat';
  (window as any).csSync?.(form);
});
// Posle čuvanja sadržaj stiže nov: vraćaju se izabrani filteri.
document.addEventListener('admin:swapped', () => {
  if (!$('rz-q')) return;
  $<HTMLInputElement>('rz-q')!.value = f.q; $<HTMLSelectElement>('rz-g')!.value = f.g;
  const c = $<HTMLSelectElement>('rz-c');
  if (c) c.value = f.c;
  if (!c || c.value !== f.c) { f.c = ''; if (c) c.value = ''; }
  (window as any).csSync?.($('rz-f'));
  apply();
});
apply();

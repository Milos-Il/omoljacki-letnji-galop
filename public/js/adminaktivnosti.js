/* Aktivnosti: filteri i strane bez osvežavanja, detalji u desnom panelu ili preko celog ekrana. Stanje je u adresi, pa rade „nazad“ i osvežavanje. */
(function () {
  var ak = document.getElementById('ak'); if (!ak) return;
  var form = document.getElementById('ak-f'), list = document.getElementById('ak-list'), pane = document.getElementById('ak-d'), BASE = '/dashboard/aktivnosti';
  var wide = window.matchMedia('(min-width: 1240px)'), timer, seq = 0, dseq = 0, pushed = false, from = null;
  var $ = function (n) { return form.elements[n]; };

  /* ---- Adresa ---- */
  function here() { return new URL(location.href); }
  function query() {
    var p = new URLSearchParams();
    new FormData(form).forEach(function (v, k) { if (String(v).trim() && !(($('p').value !== 'raz') && (k === 'od' || k === 'do'))) p.set(k, String(v).trim()); });
    return p;
  }
  function plain(u) { var x = new URL(u, location.origin); x.searchParams.delete('a'); return x.pathname + x.search; }
  function setForm(u) {
    var p = new URL(u, location.origin).searchParams;
    ['tab', 'q', 'p', 'od', 'do', 'tip', 'ko', 'izvor', 'trka', 'kat', 'red'].forEach(function (k) { if ($(k)) $(k).value = p.get(k) || ''; });
    shape(); if (window.csSync) window.csSync(form);
  }
  function shape() { form.setAttribute('data-tab', $('tab').value || 'sve'); form.querySelector('.ak-dates').hidden = $('p').value !== 'raz'; $('q').placeholder = $('tab').value === 'prijave' ? 'Ime ili startni broj' : 'Pretraži aktivnosti…'; }

  /* ---- Lista ---- */
  async function load(u, how) {
    clearTimeout(timer); var my = ++seq; list.classList.add('loading');
    try {
      var res = await fetch(u, { credentials: 'same-origin', headers: { 'X-Deo': 'lista' } });
      if (my !== seq) return;
      if (res.redirected && res.url.indexOf('/login') !== -1) { location.reload(); return; }
      var doc = new DOMParser().parseFromString(await res.text(), 'text/html'), nl = doc.getElementById('ak-list');
      if (!res.ok || !nl) throw new Error('x');
      list.innerHTML = nl.innerHTML; document.getElementById('ak-tabs').innerHTML = doc.getElementById('ak-tabs').innerHTML;
      if (how) history[how + 'State'](null, '', plain(u));
      mark();
      return true;
    } catch (x) { if (my === seq) window.adminToast('Nije uspelo da se učita. Proveri vezu.', 'err'); } finally { if (my === seq) list.classList.remove('loading'); }
  }
  function apply(how) { hide(); var q = query().toString(); return load(BASE + (q ? '?' + q : ''), how); }
  form.addEventListener('submit', function (e) { e.preventDefault(); apply('push'); });
  form.addEventListener('input', function (e) { if (e.target.name === 'q') { clearTimeout(timer); timer = setTimeout(function () { apply('replace'); }, 280); } });
  form.addEventListener('change', function (e) {
    if (e.target.name === 'q') return;
    shape();
    if (e.target.name === 'p' && e.target.value === 'raz' && !$('od').value && !$('do').value) { $('od').focus(); return; } /* čeka se izbor datuma */
    /* Kucanje godine prolazi kroz 0002, 0020…: čeka se ceo datum. */
    if (e.target.type === 'date') { if (e.target.value && e.target.value < '2000') return; clearTimeout(timer); timer = setTimeout(function () { apply('push'); }, 350); return; }
    apply('push');
  });
  form.querySelector('.ak-more').addEventListener('click', function () { var on = form.classList.toggle('more'); this.setAttribute('aria-expanded', String(on)); });

  /* ---- Detalji ---- */
  function mark() { var id = here().searchParams.get('a'); list.querySelectorAll('tbody tr').forEach(function (r) { var a = r.querySelector('.ak-o'), on = a.getAttribute('data-a') === id; r.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }
  /* Preko celog ekrana ostatak strane se isključuje, da fokus ne pobegne iza. */
  function cover() {
    var on = ak.classList.contains('open') && !wide.matches;
    document.body.classList.toggle('ak-lock', on);
    [document.getElementById('ak-main'), document.getElementById('ak-top-area'), document.getElementById('admin-top'), document.getElementById('ubar'), document.querySelector('.bottom-nav'), document.querySelector('.ui-ph')].forEach(function (n) { if (n) n.inert = on; });
    if (on) { pane.setAttribute('role', 'dialog'); pane.setAttribute('aria-modal', 'true'); } else { pane.removeAttribute('role'); pane.removeAttribute('aria-modal'); }
  }
  function hide() { dseq++; if (!ak.classList.contains('open')) return; ak.classList.remove('open'); pane.hidden = true; pane.textContent = ''; pushed = false; cover(); }
  async function show(id, how) {
    var my = ++dseq, u = here(); u.searchParams.set('a', id);
    if (how) history[how + 'State'](null, '', u.pathname + u.search);
    mark(); pane.classList.add('loading');
    try {
      var res = await fetch(BASE + '/' + id, { credentials: 'same-origin', headers: { 'X-Deo': '1' } });
      if (my !== dseq) return;
      if (res.redirected) { location.reload(); return; }
      if (!res.ok) throw new Error('x');
      pane.innerHTML = await res.text(); pane.hidden = false; pane.scrollTop = 0; ak.classList.add('open'); cover();
      var h = document.getElementById('ak-dt'); if (h) h.focus({ preventScroll: true });
    } catch (x) { if (my === dseq) window.adminToast('Detalji nisu učitani. Proveri vezu.', 'err'); } finally { if (my === dseq) pane.classList.remove('loading'); }
  }
  function close() {
    var id = here().searchParams.get('a');
    if (pushed) { history.back(); } else { hide(); history.replaceState(null, '', plain(location.href)); mark(); refocus(id); }
  }
  function refocus(id) { var a = id && list.querySelector('.ak-o[data-a="' + id + '"]'); if (a) a.focus({ preventScroll: true }); }

  ak.addEventListener('click', function (e) {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    var x = e.target.closest('[data-close]'); if (x) { e.preventDefault(); close(); return; }
    if (!e.target.closest('#ak-main')) return;
    var a = e.target.closest('a'), row = e.target.closest('tbody tr');
    if (row && (!a || a.matches('.ak-o'))) {
      if (!a && String(window.getSelection())) return; /* označavanje teksta nije klik */
      e.preventDefault(); var id = row.querySelector('.ak-o').getAttribute('data-a');
      if (ak.classList.contains('open')) { if (id !== here().searchParams.get('a')) { from = id; show(id, 'replace'); } } else { pushed = true; from = id; show(id, 'push'); }
      return;
    }
    if (a && a.getAttribute('href').split('?')[0] === BASE) {
      e.preventDefault(); hide(); setForm(a.href); load(plain(a.href), 'push').then(function (ok) { if (ok && a.closest('.ak-pg')) document.getElementById('ak-list').scrollIntoView({ block: 'start' }); });
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !document.querySelector('dialog[open]') && ak.classList.contains('open') && !document.querySelector('[data-pop][aria-expanded="true"], .cs-open')) close(); }, true); /* pre ostalih, da jedan Escape zatvori samo jedno */
  var shown = plain(location.href);
  window.addEventListener('popstate', async function () {
    var u = plain(location.href), id = here().searchParams.get('a'), was = ak.classList.contains('open') && pane.querySelector('h2') ? from : null;
    pushed = false; setForm(u);
    if (u !== shown || !list.querySelector('tbody')) { hide(); await load(u, ''); }
    if (id) show(id, ''); else { hide(); mark(); refocus(was); }
  });
  /* Poslednja učitana lista, da „nazad“ iz detalja ne učitava ponovo. */
  var _load = load; load = async function (u, how) { var ok = await _load(u, how); if (ok) shown = plain(u); return ok; };
  wide.addEventListener('change', cover);
  /* Klik na dan u grafikonu: sve aktivnosti tog dana, da se broj u tabeli slaže sa grafikonom. */
  window.akDay = function (day) {
    hide(); var u = BASE + '?p=raz&od=' + day + '&do=' + day; setForm(u);
    load(u, 'push').then(function (ok) { if (ok) ak.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
  };
  shape(); cover(); mark();
  if (ak.classList.contains('open') && wide.matches && !window.scrollY) ak.scrollIntoView({ block: 'start' }); /* veza ka jednoj aktivnosti: detalji su ispod grafikona */
})();

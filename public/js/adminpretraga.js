/* Globalna pretraga panela (Ctrl/Cmd+K) i otvaranje tačnog polja iz adrese (?polje=…). Pojam za pretragu ostaje u pregledaču. */
(function () {
  if (window.__adminSearch) return; window.__adminSearch = true;
  var $ = function (id) { return document.getElementById(id); };

  /* ================= Otvaranje polja iz adrese ================= */
  var mark;
  function target(p) {
    var key = p.get('polje'); if (!key) return null;
    var cf = document.querySelector('#content-form .cf[data-key="' + CSS.escape(key) + '"]');
    if (!cf) { var el = $(key); return el ? { box: el.matches('input, textarea, select') ? el.closest('label') || el.parentNode : el, el: el } : null; }
    if (p.get('celina')) return { box: cf.closest('.ui-acc') || cf, el: null };
    var row = p.get('stavka') && cf.querySelectorAll('.lrows > .lrow')[Number(p.get('stavka')) - 1];
    return { box: row || cf, el: null };
  }
  function reveal() {
    var t = target(new URLSearchParams(location.search)); if (!t) return false;
    /* sve zatvorene celine oko polja se otvaraju, i prozor u kom je polje */
    for (var n = t.box; n && n !== document.body; n = n.parentElement) {
      if (n.tagName === 'DETAILS') n.setAttribute('open', '');
      else if (n.tagName === 'DIALOG' && !n.open) n.showModal();
      else if (n.classList.contains('sec') && window.adminSecOpen) window.adminSecOpen(n);
    }
    var ed = $('editor'), sum = t.box.matches('.lrow:not(.open)') && t.box.querySelector('.lsum');
    if (ed && ed.classList.contains('viewing')) ed.querySelector('[data-tab="edit"]').click();
    if (sum) sum.click();
    if (mark) { clearTimeout(mark.t); mark.el.classList.remove('gs-found'); }
    t.box.classList.remove('gs-found'); void t.box.offsetWidth; t.box.classList.add('gs-found');
    var tall = t.box.getBoundingClientRect().height > innerHeight * .6;
    t.box.scrollIntoView({ block: tall ? 'start' : 'center', behavior: 'instant' });
    mark = { el: t.box, t: setTimeout(function () { t.box.classList.remove('gs-found'); }, 4000) };
    /* fokus na okvir, a ne u polje: čitač pročita naziv, a na telefonu se ne otvara tastatura */
    if (!t.box.hasAttribute('tabindex')) t.box.setAttribute('tabindex', '-1');
    t.box.focus({ preventScroll: true });
    return true;
  }
  /* posle učitavanja, kad ostale skripte panela postave svoje stanje */
  function start() { if (new URLSearchParams(location.search).get('polje')) requestAnimationFrame(reveal); }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);

  /* ================= Pretraga ================= */
  var dlg = $('gs'); if (!dlg) return;
  var q = $('gs-q'), list = $('gs-list'), msg = $('gs-m'), body = $('gs-b'), clear = dlg.querySelector('.gs-c');
  var NAMES = ['Stranice panela', 'Sekcije i polja', 'Sadržaj sajta'], FIRST = 5, MAX = 40;
  var data = null, seq = 0, timer, act = -1, more = [false, false, false], opts = [], last = null;

  /* Isto kao norm() na serveru, uz položaj svakog znaka u izvornom tekstu (za isticanje). */
  var CYR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'd', е: 'e', ж: 'z', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'c', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'c', џ: 'dz', ш: 's' };
  function fold(s) {
    var n = '', at = [];
    for (var i = 0; i < s.length; i++) {
      var c = s[i].toLowerCase(), o = CYR[c] || (/\s/.test(c) ? ' ' : c === 'đ' ? 'd' : c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
      for (var j = 0; j < o.length; j++) {
        if (o[j] === 'j' && n[n.length - 1] === 'd') continue; /* dj = đ */
        if (o[j] === ' ' && (!n || n[n.length - 1] === ' ')) continue;
        n += o[j]; at.push(i);
      }
    }
    return { n: n, at: at };
  }
  var edge = function (s, i) { return i === 0 || !/[a-z0-9]/.test(s[i - 1]); };

  function prepare(rows) { rows.forEach(function (r) { r.f = fold(r.t); r.e = fold(r.p + ' ' + r.k + ' ' + (r.w || '')).n; r.o = fold(r.w || '').n; }); return rows; }
  /* Najbolje podudaranje je najmanji broj; -1 = ne odgovara. Bar najduža reč mora biti u samom nazivu ili tekstu, da putanja sama ne vrati pola panela. */
  function score(r, all, words, main) {
    var t = r.f.n;
    if (t.indexOf(main) < 0 && r.o.indexOf(main) < 0) return -1;
    for (var i = 0; i < words.length; i++) if (t.indexOf(words[i]) < 0 && r.e.indexOf(words[i]) < 0) return -1;
    if (t === all) return 0;
    var at = t.indexOf(all);
    if (at === 0) return 1;
    if (at > 0) return edge(t, at) ? 2 : 4;
    return words.every(function (w) { return t.indexOf(w) >= 0; }) ? 3 : t.indexOf(main) >= 0 ? 5 : 6;
  }

  function text(p, r, words) {
    /* isečak oko prvog pogotka, sa istaknutim pojmom; sve ide kao običan tekst */
    var hit = [], s = r.t, from = 0, to = s.length;
    words.forEach(function (w) { for (var i = r.f.n.indexOf(w); i >= 0 && hit.length < 30; i = r.f.n.indexOf(w, i + w.length)) hit.push([r.f.at[i], r.f.at[i + w.length - 1] + 1]); });
    hit.sort(function (a, b) { return a[0] - b[0]; });
    if (s.length > 110) {
      from = Math.max(0, (hit.length ? hit[0][0] : 0) - 38); to = Math.min(s.length, from + 105);
      if (from) { var sp = s.slice(from, from + 15).search(/\s/); if (sp >= 0 && from + sp + 1 <= hit[0][0]) from += sp + 1; }
      if (to < s.length) { var e = s.slice(0, to).search(/\s\S*$/); if (e > from && (!hit.length || e >= hit[0][1])) to = e; }
    }
    if (from) p.appendChild(document.createTextNode('…'));
    var pos = from;
    hit.forEach(function (h) {
      var a = Math.max(h[0], pos), b = Math.min(h[1], to); if (b <= a) return;
      if (a > pos) p.appendChild(document.createTextNode(s.slice(pos, a)));
      var m = document.createElement('mark'); m.textContent = s.slice(a, b); p.appendChild(m); pos = b;
    });
    p.appendChild(document.createTextNode(s.slice(pos, to) + (to < s.length ? '…' : '')));
  }
  function mk(p, tag, cls, t) { var e = document.createElement(tag); if (cls) e.className = cls; if (t != null) e.textContent = t; p.appendChild(e); return e; }

  function select(i, scroll) {
    if (act >= 0 && opts[act]) { opts[act].setAttribute('aria-selected', 'false'); opts[act].classList.remove('on'); }
    act = i;
    if (i < 0) { q.removeAttribute('aria-activedescendant'); return; }
    opts[i].setAttribute('aria-selected', 'true'); opts[i].classList.add('on'); q.setAttribute('aria-activedescendant', opts[i].id);
    if (scroll) opts[i].scrollIntoView({ block: 'nearest' });
    if (scroll && i === 0) body.scrollTop = 0;
  }
  function draw() {
    if (!data) return;
    var raw = q.value.trim(), all = fold(raw).n.trim(), words = all.split(' ').filter(Boolean), groups = [[], [], []], total = 0;
    clear.hidden = !q.value; list.textContent = ''; opts = []; act = -1;
    if (all.length < 2) { data.forEach(function (r) { if (r.g === 0 && (r.p === r.t || r.p.indexOf(' → ') < 0)) groups[0].push(r); }); words = []; }
    else {
      var main = words.reduce(function (a, b) { return b.length > a.length ? b : a; });
      data.forEach(function (r, i) { var s = score(r, all, words, main); if (s >= 0) { r.s = s; r.n = i; groups[r.g].push(r); } });
      groups.forEach(function (x) { x.sort(function (a, b) { return a.s - b.s || a.n - b.n; }); });
    }
    /* prvo grupa sa najboljim podudaranjem, npr. tačan naziv sekcije ispred delimičnog naziva strane */
    var order = [0, 1, 2]; if (words.length) order.sort(function (a, b) { return (groups[a].length ? groups[a][0].s : 9) - (groups[b].length ? groups[b][0].s : 9) || a - b; });
    order.forEach(function (g) {
      var rows = groups[g]; total += rows.length; if (!rows.length) return;
      var sec = mk(list, 'div', 'gs-g'); sec.setAttribute('role', 'group'); sec.setAttribute('aria-labelledby', 'gs-g' + g);
      var h = mk(sec, 'div', 'gs-t'); h.id = 'gs-g' + g; mk(h, 'span', '', NAMES[g]); if (words.length) mk(h, 'small', '', rows.length);
      rows.slice(0, !words.length ? 20 : more[g] ? MAX : FIRST).forEach(function (r) {
        var a = mk(sec, 'a', 'gs-o' + (g === 2 ? ' tx' : '')); a.href = r.h; a.id = 'gs-o' + opts.length; a.setAttribute('role', 'option'); a.setAttribute('aria-selected', 'false'); a.tabIndex = -1;
        mk(a, 'i', 'ti ti-' + r.i).setAttribute('aria-hidden', 'true');
        var s = mk(a, 'span', 'gs-x1'); text(mk(s, 'strong'), r, words); mk(s, 'small', '', r.p);
        mk(a, 'em', '', r.k); mk(a, 'i', 'ti ti-arrow-right go').setAttribute('aria-hidden', 'true');
        opts.push(a);
      });
      if (words.length && !more[g] && rows.length > FIRST) { var b = mk(sec, 'button', 'gs-more', 'Prikaži još (' + (Math.min(rows.length, MAX) - FIRST) + ')'); b.type = 'button'; b.tabIndex = -1; b.id = 'gs-o' + opts.length; b.setAttribute('role', 'option'); b.setAttribute('aria-selected', 'false'); b.setAttribute('data-more', g); opts.push(b); }
      else if (words.length && rows.length > MAX) mk(sec, 'p', 'gs-lim', 'Prikazano prvih ' + MAX + '. Dodaj još neku reč da suziš pretragu.');
    });
    msg.classList.toggle('sr', total > 0); msg.classList.remove('err');
    msg.textContent = words.length ? (total ? 'Rezultata: ' + total : 'Nema rezultata za „' + raw + '“. Probaj kraću reč ili drugi oblik.') : '';
    q.setAttribute('aria-expanded', String(opts.length > 0));
    if (words.length && opts.length) select(0);
    last = q.value;
  }
  async function load() {
    var my = ++seq; if (!data) { msg.className = 'gs-m'; msg.textContent = 'Učitavam…'; }
    try {
      var r = await fetch('/api/admin/pretraga', { credentials: 'same-origin' });
      if (r.status === 401) { location.reload(); return; }
      if (!r.ok) throw new Error('x');
      var j = prepare(await r.json()); if (my !== seq) return;
      var first = !data, keep = act; data = j; if (first || q.value.trim()) { draw(); if (keep > 0 && opts[keep]) select(keep); }
    } catch (x) {
      if (my !== seq || data) return; /* bez veze: ostaje prethodni spisak */
      msg.className = 'gs-m err'; msg.textContent = 'Pretraga nije učitana. '; var b = mk(msg, 'button', '', 'Pokušaj ponovo'); b.type = 'button'; b.addEventListener('click', function () { q.focus(); load(); });
    }
  }
  function open() {
    if (dlg.open) { q.focus(); q.select(); return; }
    if (document.querySelector('dialog[open]')) return; /* već je otvoren drugi prozor */
    var pop = document.querySelector('[data-pop][aria-expanded="true"]'); if (pop) pop.click();
    q.value = ''; more = [false, false, false]; dlg.showModal(); document.documentElement.classList.add('gs-lock'); q.focus(); body.scrollTop = 0;
    if (data) draw();
    load(); /* svaki put svež spisak, pa se nova vrednost nađe čim je sačuvana */
  }
  function go(a, e) {
    var u = new URL(a.href), same = u.pathname === location.pathname && u.searchParams.get('polje');
    if (same) {
      /* polje je na ovoj strani: bez učitavanja, pa nesačuvane izmene ostaju */
      var had = location.href, t; history.replaceState(null, '', u.pathname + u.search); t = target(u.searchParams);
      if (t) { if (e) e.preventDefault(); dlg.addEventListener('close', function () { reveal(); }, { once: true }); dlg.close(); return; }
      history.replaceState(null, '', had);
    }
    if (e) e.preventDefault();
    location.href = a.href; /* nesačuvane izmene čuva postojeće upozorenje pregledača */
  }

  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-search]'); if (b) open(); });
  document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.code === 'KeyK') { e.preventDefault(); open(); } });
  dlg.addEventListener('close', function () { document.documentElement.classList.remove('gs-lock'); clearTimeout(timer); });
  dlg.addEventListener('click', function (e) {
    if (e.target === dlg || e.target.closest('[data-gs-close]')) { dlg.close(); return; }
    if (e.target.closest('.gs-c')) { q.value = ''; draw(); q.focus(); return; }
    var m = e.target.closest('[data-more]'); if (m) { var at = opts.length ? opts.indexOf(m.parentNode.querySelectorAll('.gs-o')[FIRST - 1]) : 0; more[m.getAttribute('data-more')] = true; draw(); q.focus({ preventScroll: true }); select(at + 1, true); return; }
    var a = e.target.closest('.gs-o'); if (a && !(e.ctrlKey || e.metaKey || e.shiftKey || e.button)) go(a, e);
  });
  list.addEventListener('pointermove', function (e) { var a = e.target.closest('[role=option]'), i = a ? opts.indexOf(a) : -1; if (i >= 0 && i !== act) select(i); });
  q.addEventListener('input', function () { more = [false, false, false]; clear.hidden = !q.value; clearTimeout(timer); timer = setTimeout(function () { draw(); body.scrollTop = 0; }, 120); });
  q.addEventListener('keydown', function (e) {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (opts.length) select((act + (e.key === 'ArrowDown' ? 1 : act < 0 ? 0 : -1) + opts.length) % opts.length, true); }
    else if (e.key === 'Enter') { e.preventDefault(); if (q.value !== last && data) { clearTimeout(timer); draw(); } if (opts[act]) { if (opts[act].matches('[data-more]')) opts[act].click(); else go(opts[act]); } }
  });
  if (/Mac|iPhone|iPad/.test(navigator.platform)) document.querySelectorAll('.nav-s kbd').forEach(function (k) { k.textContent = '⌘K'; });
})();

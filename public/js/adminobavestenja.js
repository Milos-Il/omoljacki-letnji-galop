/* Zvonce: stanje je na serveru, po korisniku. Provera: učitavanje, povratak na stranu, otvaranje i svakih 60 s dok je strana vidljiva. */
(function () {
  var pop = document.getElementById('nt'), src = document.getElementById('nt-data');
  if (!pop || !src || !window.fetch) return;
  var list = document.getElementById('nt-list'), dot = document.getElementById('nt-dot'), note = document.getElementById('nt-note'), bell = dot.parentNode;
  var data = JSON.parse(src.textContent), URL_ = '/api/admin/obavestenja', EVERY = 60000;
  var open = false, fresh = {}, seen = 0, fails = 0, last = Date.now(), timer, dead = false, busy = null;
  try { localStorage.removeItem('nt-seen'); } catch (x) { /* staro pamćenje po uređaju */ }
  var bc = window.BroadcastChannel ? new BroadcastChannel('galop-obavestenja') : null;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function paint() {
    var isNew = data.top > data.last;
    dot.hidden = !isNew;
    bell.setAttribute('aria-label', 'Obaveštenja' + (isNew ? ', ima novih' : ''));
    /* Na strani Poruke broj vodi sama strana */
    if (!document.getElementById('mx')) document.querySelectorAll('.js-unread').forEach(function (b) { b.textContent = data.msgs; b.hidden = !data.msgs; });
    var at = list.scrollTop, group = '';
    list.textContent = '';
    data.items.forEach(function (n) {
      if (n.group !== group) { group = n.group; list.appendChild(el('li', 'nt-g', group)); }
      var li = el('li', fresh[n.id] || n.id > data.last ? 'fresh' : ''), a = el(n.href ? 'a' : 'div', 'nt-i'), ico = el('span', 'nt-ico'), tx = el('span', 'nt-t');
      if (n.href) a.href = n.href;
      ico.appendChild(el('i', 'ti ti-' + n.icon)).setAttribute('aria-hidden', 'true');
      tx.appendChild(el('b', '', n.title)); if (n.text) tx.appendChild(document.createTextNode(n.text));
      if (!n.href) tx.appendChild(el('small', '', 'Više ne postoji'));
      if (li.className) tx.appendChild(el('span', 'sr', ' (novo)'));
      a.appendChild(ico); a.appendChild(tx); a.appendChild(el('time', '', n.time)); li.appendChild(a); list.appendChild(li);
    });
    if (!data.items.length) list.appendChild(el('li', 'none', 'Još nema obaveštenja.'));
    list.scrollTop = at;
  }
  function plan() { clearTimeout(timer); if (!dead && !document.hidden) timer = setTimeout(sync, Math.min(300000, EVERY * Math.pow(2, fails))); }

  async function ask(opt, q) {
    var r = await fetch(URL_ + (q || ''), Object.assign({ credentials: 'same-origin', cache: 'no-store' }, opt));
    if (r.status === 401 || r.status === 403) { dead = true; clearTimeout(timer); throw new Error('sesija'); }
    if (r.status === 204) return null;
    if (!r.ok) throw new Error('http');
    return r.json();
  }
  /* Vraća true kad je stanje sa servera sigurno stiglo. Istovremeni pozivi dele jedan zahtev. */
  function sync() {
    if (dead) return Promise.resolve(false);
    if (busy) return busy;
    clearTimeout(timer); last = Date.now();
    busy = (async function () {
      try {
        var d = await ask(null, '?v=' + encodeURIComponent(data.v));
        if (d) { data = d; paint(); }
        fails = 0;
        /* Ranije označavanje nije uspelo: pokušava se ponovo za isto što je tada viđeno. */
        if (seen > data.last) await mark(seen);
        return true;
      } catch (x) { fails++; return false; } finally { busy = null; plan(); }
    })();
    return busy;
  }
  async function mark(upto) {
    seen = upto;
    var d = await ask({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ upto: upto }) });
    seen = 0;
    if (d) data = d;
    paint();
    if (bc) bc.postMessage(1);
  }
  async function opened() {
    open = true; note.hidden = true; paint(); list.scrollTop = 0;
    /* Prvo se dovuče najnovije, pa se označi tačno ono što je prikazano. Što stigne posle toga ostaje novo. */
    var ok = await sync();
    if (!open) return;
    data.items.forEach(function (n) { if (n.id > data.last) fresh[n.id] = 1; });
    paint();
    if (ok && data.top > data.last) { try { await mark(data.top); } catch (x) { ok = false; plan(); } }
    note.hidden = ok; /* tačkica nestaje tek kad server potvrdi */
  }
  document.addEventListener('admin:pop', function (e) {
    if (e.detail.id !== 'nt') return;
    if (e.detail.on) opened(); else { open = false; fresh = {}; paint(); }
  });
  pop.querySelector('.nt-x').addEventListener('click', function () { bell.click(); bell.focus(); });
  /* Poruka koja je stigla posle učitavanja strane Poruke još nije u listi, pa se strana osveži. */
  list.addEventListener('click', function (e) {
    var a = e.target.closest('a'), m = a && /^\/dashboard\/poruke#p(\d+)$/.exec(a.getAttribute('href'));
    if (m && location.pathname === '/dashboard/poruke' && !document.getElementById('msg-' + m[1])) { e.preventDefault(); history.replaceState(null, '', a.getAttribute('href')); location.reload(); }
  });
  function back() { if (!document.hidden) { if (Date.now() - last > 3000) sync(); else plan(); } else clearTimeout(timer); }
  document.addEventListener('visibilitychange', back);
  window.addEventListener('focus', back);
  window.addEventListener('online', function () { fails = 0; sync(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) sync(); });
  document.addEventListener('admin:swapped', function () { sync(); });
  if (bc) bc.onmessage = function () { sync(); };
  paint(); plan();
})();

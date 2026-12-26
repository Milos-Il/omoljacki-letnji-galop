/* Poruke: izbor poruke ide preko #p<id> u adresi, pa „nazad“ na telefonu vraća na listu. */
(function () {
  var mx = document.getElementById('mx'); if (!mx) return;
  var $ = function (s, r) { return (r || mx).querySelector(s); }, items = function () { return Array.prototype.slice.call(mx.querySelectorAll('.mx-list li')); };
  var view = $('.mx-view'), q = $('#mx-q'), filter = '', cur = null, inApp = false;
  var item = function (id) { return $('.mx-list li[data-id="' + id + '"]'); }, art = function (id) { return document.getElementById('msg-' + id); };

  async function post(action, id) {
    var fd = new FormData(); fd.append('action', action); fd.append('id', id);
    try {
      var r = await fetch('/api/admin/message', { method: 'POST', body: fd, credentials: 'same-origin' });
      if (r.url.indexOf('/dashboard/login') !== -1 || r.status === 401) { location.reload(); return false; }
      if (!r.ok) throw new Error('http');
      return true;
    } catch (x) { return false; }
  }
  function fail() { window.adminToast('Nije uspelo. Proveri vezu i pokušaj ponovo.', 'err'); }

  function counts() {
    var all = items(), n = all.filter(function (l) { return l.classList.contains('new'); }).length;
    $('[data-n=all]').textContent = all.length; $('[data-n=new]').textContent = n; $('[data-n=read]').textContent = all.length - n;
    document.querySelectorAll('.js-unread').forEach(function (b) { b.textContent = n; b.hidden = !n; });
  }
  /* Otvorena poruka ostaje na listi i kad više ne spada u filter, da ne nestane pod prstom. */
  function apply(strict) {
    var words = q.value.toLowerCase().split(/\s+/).filter(Boolean), n = 0;
    items().forEach(function (l) {
      var isNew = l.classList.contains('new'), s = art(l.getAttribute('data-id')).getAttribute('data-s');
      var ok = (!filter || (filter === 'new') === isNew || (!strict && l.getAttribute('data-id') === cur && !l.hidden)) && words.every(function (w) { return s.indexOf(w) !== -1; });
      l.hidden = !ok; if (ok) n++;
    });
    $('#mx-none').hidden = n > 0;
  }

  async function route() {
    var id = (/^#p(\d+)$/.exec(location.hash) || [])[1] || null, a = id && art(id);
    if (!a) id = null;
    if (cur && art(cur)) { art(cur).hidden = true; }
    items().forEach(function (l) { var on = l.getAttribute('data-id') === id; l.classList.toggle('on', on); if (on) $('a', l).setAttribute('aria-current', 'true'); else $('a', l).removeAttribute('aria-current'); });
    cur = id; mx.classList.toggle('open', !!id); $('.mx-empty').hidden = !!id;
    if (!id) return;
    a.hidden = false; view.scrollTop = 0;
    if (matchMedia('(max-width: 1000px)').matches) { scrollTo(0, 0); view.focus({ preventScroll: true }); }
    var l = item(id);
    if (l.classList.contains('new')) {
      l.classList.remove('new'); counts(); apply();
      if (!(await post('read', id))) { if (item(id)) { item(id).classList.add('new'); counts(); } fail(); }
    }
  }
  function close() {
    if (inApp) { inApp = false; history.back(); } else { history.replaceState(null, '', location.pathname); route(); }
  }

  mx.addEventListener('click', async function (e) {
    var link = e.target.closest('.mx-list a'); if (link) { inApp = inApp || !cur; if (cur) { e.preventDefault(); history.replaceState(null, '', link.getAttribute('href')); route(); } return; }
    var b = e.target.closest('button'); if (!b) return;
    if (b.matches('#mx-f button')) {
      filter = b.getAttribute('data-f'); mx.querySelectorAll('#mx-f button').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      apply(true);
    } else if (b.matches('.mx-back')) close();
    else if (b.matches('.mx-copy')) {
      try { await navigator.clipboard.writeText(b.getAttribute('data-copy')); window.adminToast('E-adresa je kopirana.', 'ok'); } catch (x) { window.adminToast('Kopiranje nije uspelo, označi adresu ručno.', 'err'); }
    } else if (b.matches('.mx-unread')) {
      var id = cur; b.disabled = true;
      if (await post('unread', id)) { item(id).classList.add('new'); counts(); close(); window.adminToast('Vraćena u nove.', 'ok'); } else fail();
      b.disabled = false;
    } else if (b.matches('.mx-del')) {
      var d = cur;
      if (!(await window.adminConfirm('Obrisati poruku: ' + $('h2', art(d)).textContent + '? Ovo ne može da se vrati.'))) return;
      if (!(await post('delete', d))) { fail(); return; }
      close(); item(d).remove(); art(d).remove(); if (cur === d) cur = null; counts(); apply(); window.adminToast('Obrisano.', 'ok');
    }
  });
  q.addEventListener('input', function () { apply(true); });
  window.addEventListener('hashchange', route);
  document.getElementById('mx-reload').addEventListener('click', function (e) { e.preventDefault(); location.reload(); });
  route();
})();

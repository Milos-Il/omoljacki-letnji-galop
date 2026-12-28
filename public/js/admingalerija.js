/* Galerija u panelu: pretraga albuma, otpremanje, označavanje, uvećan pregled. Slušaoci su na document-u, pa rade i posle zamene sadržaja. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var box = function () { return $('#fotografije'); }, album = function () { return box().getAttribute('data-album'); };

  async function post(fields, ids) {
    var fd = new FormData(); fd.append('album', album());
    for (var k in fields) [].concat(fields[k]).forEach(function (v) { fd.append(k, v); });
    (ids || []).forEach(function (i) { fd.append('ids', i); });
    try {
      var r = await fetch('/api/admin/foto', { method: 'POST', body: fd, credentials: 'same-origin' }), u = new URL(r.url);
      if (u.pathname.indexOf('/dashboard/login') === 0) { location.reload(); return false; }
      if (!r.ok || !u.searchParams.get('msg')) throw new Error('x');
      window.__adminFlash(u.searchParams.get('msg'));
      return true;
    } catch (x) { window.adminToast('Nije uspelo. Proveri vezu i pokušaj ponovo.', 'err'); return false; }
  }
  /* Osvežava albume i mrežu, bez diranja otpremanja koje je u toku */
  async function refresh() {
    var res = await fetch(location.href, { credentials: 'same-origin' });
    var doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    ['#g-albums', '#g-photos', '#g-count'].forEach(function (s) { var a = $(s), b = $(s, doc); if (a && b) a.innerHTML = b.innerHTML; });
    if (box() && $('#fotografije', doc)) box().setAttribute('data-cover', $('#fotografije', doc).getAttribute('data-cover'));
    filterAlbums();
  }

  /* ---- Albumi ---- */
  function filterAlbums() {
    var q = $('#g-q'), y = $('#g-year'), n = 0; if (!q) return;
    var words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    $$('.g-album').forEach(function (a) {
      var ok = words.every(function (w) { return a.getAttribute('data-t').indexOf(w) !== -1; }) && (!y || !y.value || y.value === a.getAttribute('data-y'));
      a.hidden = !ok; if (ok) n++;
    });
    $('#g-none').hidden = n > 0;
  }

  /* ---- Prikaz: mreža ili lista ---- */
  function mode(m) {
    var b = box(); if (!b) return;
    if (!m) { try { m = localStorage.getItem('g-mode'); } catch (x) { /* bez pamćenja */ } }
    m = m === 'list' ? 'list' : 'grid'; b.classList.toggle('list', m === 'list');
    $$('#g-mode button').forEach(function (x) { var on = x.getAttribute('data-m') === m; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
  }

  /* ---- Označavanje ---- */
  var picked = function () { return $$('.gp').filter(function (p) { return $('.gsel', p).checked; }); };
  function count() {
    var n = picked().length, all = $$('.gp').length, a = $('#g-all'); if (!a) return;
    $('#g-sel').textContent = n; $('#g-bulk').classList.toggle('has', n > 0); a.checked = n > 0 && n === all; a.indeterminate = n > 0 && n < all;
  }
  var id = function (p) { return p.getAttribute('data-id'); };
  async function remove(list) {
    var n = list.length;
    if (!n || !(await window.adminConfirm(n === 1 ? 'Obrisati fotografiju? Ovo ne može da se vrati.' : 'Obrisati označene fotografije (' + n + ')? Ovo ne može da se vrati.'))) return false;
    if (!(await post({ action: 'bulk', op: 'delete' }, list.map(id)))) return false;
    await refresh(); return true;
  }

  /* ---- Uvećan pregled ---- */
  var cur = 0;
  function show(i) {
    var v = $('#g-view'), ps = $$('.gp');
    if (!ps.length) { if (v.open) v.close(); return; }
    cur = (i + ps.length) % ps.length;
    var p = ps[cur], races = p.getAttribute('data-races').split(','), cover = p.classList.contains('cover');
    $('.gv-img img', v).src = '/foto/' + id(p) + '/f';
    $('.gv-i', v).textContent = (cur + 1) + ' / ' + ps.length;
    $$('.g-races input', v).forEach(function (c) { c.checked = races.indexOf(c.value) !== -1; });
    $('.gv-cover', v).disabled = cover; $('.gv-cover span', v).textContent = cover ? 'Ovo je naslovna' : 'Postavi kao naslovnu';
    $('.gv-p', v).hidden = $('.gv-n', v).hidden = ps.length < 2;
    if (!v.open) v.showModal();
  }

  document.addEventListener('click', async function (e) {
    var t = e.target.closest && e.target.closest('button'); if (!t) return;
    var v = $('#g-view');
    if (t.matches('.gp-img')) show($$('.gp').indexOf(t.closest('.gp')));
    else if (t.matches('.gp-del')) remove([t.closest('.gp')]);
    else if (t.id === 'g-del') remove(picked());
    else if (t.matches('#g-mode button')) { var m = t.getAttribute('data-m'); try { localStorage.setItem('g-mode', m); } catch (x) { /* bez pamćenja */ } mode(m); }
    else if (t.matches('.gv-p')) show(cur - 1);
    else if (t.matches('.gv-n')) show(cur + 1);
    else if (t.matches('.gv-del')) { if (await remove([$$('.gp')[cur]])) show(Math.min(cur, $$('.gp').length - 1)); }
    else if (t.matches('.gv-cover')) { t.disabled = true; if (await post({ action: 'cover', id: id($$('.gp')[cur]) })) await refresh(); if (v.open) show(cur); }
    else if (t.id === 'up-go') $('#up-files').click();
    else if (t.id === 'up-stop') stop = true;
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'g-q') filterAlbums(); });
  document.addEventListener('change', async function (e) {
    var t = e.target;
    if (t.id === 'g-year') filterAlbums();
    else if (t.id === 'g-all') { $$('.gsel').forEach(function (c) { c.checked = t.checked; }); count(); }
    else if (t.matches('.gsel')) count();
    else if (t.id === 'g-race' && t.value) {
      var val = t.value, ps = picked(); t.value = ''; if (window.csSync) window.csSync(t.closest('.bulk'));
      if (!ps.length) { window.adminToast('Prvo označi bar jednu fotografiju.', 'err'); return; }
      var keep = ps.map(id);
      if (await post({ action: 'bulk', op: val[0] === '+' ? 'tag' : 'untag', race: val.slice(1) }, keep)) {
        await refresh(); $$('.gp').forEach(function (p) { $('.gsel', p).checked = keep.indexOf(id(p)) !== -1; }); count();
      }
    } else if (t.matches('#g-view .g-races input')) {
      var p = $$('.gp')[cur], on = $$('#g-view .g-races input:checked');
      if (await post({ action: 'save', id: id(p), races: on.map(function (c) { return c.value; }) })) {
        p.setAttribute('data-races', on.map(function (c) { return c.value; }).join(',')); $('.gp-r', p).textContent = on.map(function (c) { return c.getAttribute('data-n'); }).join(', ');
      } else t.checked = !t.checked;
    } else if (t.id === 'up-files') { var fs = Array.prototype.slice.call(t.files); t.value = ''; upload(fs); }
  });
  document.addEventListener('keydown', function (e) {
    var v = $('#g-view'); if (!v || !v.open || e.target.type === 'checkbox' || document.querySelector('dialog.confirm[open]')) return;
    if (e.key === 'ArrowLeft') show(cur - 1); else if (e.key === 'ArrowRight') show(cur + 1);
  });
  /* Prevlačenje prstom levo i desno */
  var tx = null;
  document.addEventListener('touchstart', function (e) { tx = e.touches.length === 1 && e.target.closest('.gv-img') ? e.touches[0].clientX : null; }, { passive: true });
  document.addEventListener('touchend', function (e) { if (tx === null) return; var d = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(d) > 50) show(cur + (d < 0 ? 1 : -1)); });

  /* ---- Otpremanje: slike se smanjuju u pregledaču, pa šalju jedna po jedna ---- */
  function draw(bmp, max, q) {
    var k = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise(function (r) { c.toBlob(function (b) { r({ b: b, w: c.width, h: c.height }); }, 'image/jpeg', q); });
  }
  async function prepare(file) {
    var bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }), full, thumb, i;
    var F = [[1800, 0.82], [1600, 0.74], [1400, 0.68], [1200, 0.62]], T = [[520, 0.72], [480, 0.6], [400, 0.5]];
    for (i = 0; i < F.length; i++) { full = await draw(bmp, F[i][0], F[i][1]); if (full.b && full.b.size <= 1000000) break; }
    for (i = 0; i < T.length; i++) { thumb = await draw(bmp, T[i][0], T[i][1]); if (thumb.b && thumb.b.size <= 120000) break; }
    if (bmp.close) bmp.close();
    if (!full.b || full.b.size > 1000000) throw new Error('prevelika');
    return { full: full, thumb: thumb };
  }
  var busy = false, stop = false;
  async function upload(files) {
    if (!files.length) return;
    if (busy) { window.adminToast('Sačekaj da se završi otpremanje koje je u toku.', 'err'); return; }
    var pics = files.filter(function (f) { return /^image\//.test(f.type); }), bad = files.filter(function (f) { return pics.indexOf(f) === -1; }).map(function (f) { return f.name; });
    var races = $$('#up-races input:checked').map(function (c) { return c.value; }), to = album();
    var P = $('#up-prog'), bar = $('.ui-progress', P), msg = $('p', P), ok = 0, done = 0;
    var group = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(8)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); /* ceo ovaj izbor je jedan događaj u istoriji */
    busy = true; stop = false; P.hidden = false; $('#up-stop').hidden = false; $('#up-go').disabled = true;
    function step(text) { var k = pics.length ? Math.round(done / pics.length * 100) : 100; bar.setAttribute('aria-valuenow', k); bar.firstElementChild.style.width = k + '%'; msg.textContent = text; }
    for (var i = 0; i < pics.length && !stop; i++) {
      step('Otpremam ' + (i + 1) + ' od ' + pics.length + '…');
      try {
        var p = await prepare(pics[i]), fd = new FormData();
        fd.append('action', 'upload'); fd.append('grupa', group); fd.append('album', to); fd.append('w', p.full.w); fd.append('h', p.full.h);
        races.forEach(function (r) { fd.append('races', r); });
        fd.append('full', p.full.b, 'f.jpg'); fd.append('thumb', p.thumb.b, 't.jpg');
        var j = await (await fetch('/api/admin/foto', { method: 'POST', body: fd, credentials: 'same-origin' })).json();
        if (!j.ok) throw new Error('x');
        ok++;
      } catch (x) { bad.push(pics[i].name); }
      done++;
    }
    step((stop ? 'Prekinuto. ' : 'Gotovo. ') + 'Otpremljeno: ' + ok + (bad.length ? '. Nije uspelo (' + bad.length + '): ' + bad.slice(0, 5).join(', ') + (bad.length > 5 ? '…' : '') : '') + '.');
    msg.classList.toggle('bad', bad.length > 0);
    busy = false; $('#up-stop').hidden = true; $('#up-go').disabled = false;
    if (ok) { try { await refresh(); } catch (x) { location.reload(); } }
    if (!bad.length && !stop) setTimeout(function () { if (!busy) P.hidden = true; }, 4000);
  }
  window.addEventListener('beforeunload', function (e) { if (busy) { e.preventDefault(); e.returnValue = ''; } });
  var hasFiles = function (e) { return box() && e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types, 'Files') !== -1; };
  document.addEventListener('dragover', function (e) { if (!hasFiles(e)) return; e.preventDefault(); $('#g-up').classList.add('over'); });
  document.addEventListener('dragleave', function (e) { if (!e.relatedTarget && box()) $('#g-up').classList.remove('over'); });
  document.addEventListener('drop', function (e) { if (!hasFiles(e)) return; e.preventDefault(); $('#g-up').classList.remove('over'); upload(Array.prototype.slice.call(e.dataTransfer.files)); });

  document.addEventListener('admin:swapped', function () { mode(); filterAlbums(); });
  mode();
})();

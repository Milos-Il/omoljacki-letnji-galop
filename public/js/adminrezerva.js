/* Preuzimanje rezervne kopije: delovi se spajaju u jedan .sql fajl u pregledaču. */
(function () {
  var busy = false;
  document.addEventListener('click', async function (e) {
    var b = e.target.closest && e.target.closest('[data-rezerva]');
    if (!b || busy) return;
    var say = document.getElementById('rk-s'), parts = [], at = '0:0', size = 0, n = 0;
    busy = true; b.classList.add('busy'); b.disabled = true;
    try {
      while (at) {
        var res = await fetch('/api/admin/rezerva?od=' + encodeURIComponent(at) + '&foto=' + b.getAttribute('data-rezerva'), { credentials: 'same-origin', cache: 'no-store' });
        if (res.status === 401) { location.reload(); return; }
        if (!res.ok) throw new Error('x');
        var blob = await res.blob();
        parts.push(blob); size += blob.size;
        at = res.headers.get('X-Dalje') || '';
        if (++n % 3 === 0 || !at) say.textContent = 'Preuzimam… ' + (size / 1048576).toFixed(1).replace('.', ',') + ' MB';
      }
      // Kopija bez završnog reda je prekinuta i ne sme da se sačuva kao ispravna.
      if ((await parts[parts.length - 1].text()).indexOf('KRAJ REZERVNE KOPIJE') < 0) throw new Error('x');
      var d = new Date(), p = function (x) { return String(x).padStart(2, '0'); }, a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(parts, { type: 'application/sql' }));
      a.download = 'galop-rezerva-' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + (b.getAttribute('data-rezerva') === '1' ? '-sa-fotografijama' : '') + '.sql';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
      fetch('/api/admin/rezerva', { method: 'POST', credentials: 'same-origin' });
      say.textContent = 'Kopija je preuzeta (' + (size / 1048576).toFixed(1).replace('.', ',') + ' MB). Sačuvaj je na sigurnom mestu.';
    } catch (x) {
      say.textContent = 'Preuzimanje nije uspelo. Pokušaj ponovo.';
      window.adminToast('Preuzimanje nije uspelo.', 'err');
    } finally { busy = false; b.classList.remove('busy'); b.disabled = false; }
  });
})();

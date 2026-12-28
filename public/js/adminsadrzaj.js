/* Editor sadržaja: liste (dodaj, obriši, prevuci), slike, vraćanje početnog, izbor strane i pregled. */
(function () {
  var form = document.getElementById('content-form'), ed = document.getElementById('editor');
  if (!form || !ed) return;
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };
  function touch() { form.dispatchEvent(new Event('input', { bubbles: true })); } /* javlja data-guard-u da ima izmena */

  /* ---- Izbor strane i prikaz Uredi / Pregled ---- */
  var sel = document.getElementById('page-sel'), here = sel && sel.value; /* Sponzori nemaju izbor strane */
  if (sel) sel.addEventListener('change', function () {
    var to = sel.value;
    sel.value = here; if (window.csSync) window.csSync(sel.closest('.f')); /* ako odustane zbog nesačuvanih izmena */
    location.href = '/dashboard/sadrzaj/' + to;
  });
  function press(group, btn) { each(group.querySelectorAll('button'), function (b) { b.classList.toggle('on', b === btn); b.setAttribute('aria-pressed', String(b === btn)); }); }
  ed.querySelector('.ed-tabs').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    press(this, b); ed.classList.toggle('viewing', b.getAttribute('data-tab') === 'view'); fit();
  });

  /* Desktop: pregled je sakriven dok se ne uključi. Izbor važi dok je kartica pregledača otvorena. */
  var tog = ed.querySelector('.ed-toggle');
  function side(on) {
    ed.classList.toggle('side', on); tog.setAttribute('aria-expanded', String(on));
    tog.querySelector('span').textContent = on ? 'Sakrij pregled' : 'Prikaži pregled';
    tog.querySelector('i').className = 'ti ti-layout-sidebar-right-' + (on ? 'collapse' : 'expand');
  }
  tog.addEventListener('click', function () {
    var on = !ed.classList.contains('side'); side(on); fit();
    try { sessionStorage.setItem('ed-side', on ? '1' : ''); } catch (x) { /* bez pamćenja */ }
  });
  try { side(sessionStorage.getItem('ed-side') === '1'); } catch (x) { /* ostaje sakriven */ }

  /* ---- Pregled: prava strana u okviru, umanjena na širinu panela ---- */
  var box = ed.querySelector('.ed-frame'), frame = box.querySelector('iframe'), dev = 390, loaded = false;
  function fit() {
    var w = box.clientWidth, h = box.clientHeight;
    if (!w) return; /* sakriven, ne učitava se */
    var k = Math.min(1, w / dev);
    frame.style.width = dev + 'px'; frame.style.height = h / k + 'px';
    frame.style.transform = 'scale(' + k + ')'; frame.style.marginLeft = Math.max(0, (w - dev * k) / 2) + 'px';
    if (!loaded) { loaded = true; show(); }
  }
  /* „Posle prijave“: nesačuvana polja se šalju samo za prikaz u okviru, pa se izgled vidi pre čuvanja. */
  var after = false, what = ed.querySelector('.ed-what'), hint = ed.querySelector('.ed-hint'), hint0 = hint.textContent, timer;
  function show() {
    if (!after) {
      // Deo strane (npr. /#sponzori) dovodi se u vidno polje samo unutar pregleda; obično sidro bi pomerilo i panel.
      var u = ed.getAttribute('data-url').split('#');
      if (u[1]) frame.addEventListener('load', function once() { frame.removeEventListener('load', once); var n = frame.contentDocument && frame.contentDocument.getElementById(u[1]); if (n) frame.contentWindow.scrollTo({ top: n.getBoundingClientRect().top + frame.contentWindow.scrollY - 90, behavior: 'instant' }); });
      frame.src = u[0]; return;
    }
    var d = document.createElement('form'); d.method = 'post'; d.action = ed.getAttribute('data-url') + '?pregled=1'; d.target = frame.name; d.hidden = true;
    new FormData(form).forEach(function (v, k) { if (typeof v !== 'string' || k.indexOf('signup_') !== 0) return; var i = document.createElement('textarea'); i.name = k; i.value = v; d.appendChild(i); });
    document.body.appendChild(d); d.submit(); d.remove();
  }
  if (what) {
    what.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      press(this, b); after = !!b.getAttribute('data-what');
      hint.textContent = after ? 'Primer podataka. Vide se i izmene koje još nisi sačuvao.' : hint0;
      if (!loaded) return;
      frame.addEventListener('load', function once() { frame.removeEventListener('load', once); var n = after && frame.contentDocument && frame.contentDocument.getElementById('potvrda'); if (n) frame.contentWindow.scrollTo({ top: n.getBoundingClientRect().top + frame.contentWindow.scrollY - 90, behavior: 'instant' }); });
      show();
    });
    form.addEventListener('input', function () { if (!after || !loaded) return; clearTimeout(timer); timer = setTimeout(refresh, 600); });
  }
  function refresh() {
    if (!loaded) return;
    var y = 0; try { y = frame.contentWindow.scrollY; } catch (x) { /* nije bitno */ }
    frame.addEventListener('load', function once() { frame.removeEventListener('load', once); try { frame.contentWindow.scrollTo({ top: y, behavior: 'instant' }); } catch (x) { /* nije bitno */ } });
    show();
  }
  ed.querySelector('.ed-view-h .seg').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    press(this, b); dev = Number(b.getAttribute('data-dev')); fit();
  });
  if (window.ResizeObserver) new ResizeObserver(fit).observe(box);
  fit();

  /* ---- Liste ---- */
  function open(row, on) { row.classList.toggle('open', on); var b = row.querySelector('.lsum'); if (b) b.setAttribute('aria-expanded', String(on)); }
  function label(row) {
    var t = row.querySelector('.lsum-t'); if (!t) return;
    t.textContent = t.getAttribute('data-sum').split(',').map(function (k) { return row.querySelector('[data-sub="' + k + '"]').value.trim(); }).filter(Boolean).join(' – ') || 'Nova stavka';
    var i = row.querySelector('.lsum-ico'), v = row.querySelector('[data-icon]');
    if (i && v) i.className = 'ti ti-' + (v.value.trim().replace(/[^a-z0-9-]/g, '') || 'point') + ' lsum-ico';
  }
  function filled(row) { return Array.prototype.some.call(row.querySelectorAll('[data-sub]'), function (el) { return el.value.trim(); }); }
  form.addEventListener('input', function (e) { var row = e.target.closest && e.target.closest('.lrow'); if (row) label(row); });
  form.addEventListener('click', async function (e) {
    var t = e.target.closest('button'); if (!t) return;
    var row = t.closest('.lrow');
    if (t.matches('.ladd')) {
      var rows = t.closest('.lblock').querySelector('.lrows');
      rows.appendChild(t.closest('.lblock').querySelector('.tpl-new').content.cloneNode(true));
      open(rows.lastElementChild, true); rows.lastElementChild.querySelector('[data-first]').focus(); touch();
    } else if (t.matches('.lsum')) open(row, !row.classList.contains('open'));
    else if (t.matches('.ldel')) {
      if (filled(row) && !(await window.adminConfirm('Obrisati ovu stavku? Sa sajta nestaje tek kad sačuvaš izmene.'))) return;
      row.remove(); touch();
    } else if (t.matches('.limg-go')) t.parentNode.querySelector('.limg-file').click();
    else if (t.matches('.limg-clear')) { logo(t.closest('.limg'), ''); touch(); }
    else if (t.matches('.img-go')) t.parentNode.querySelector('.img-file').click();
    else if (t.matches('.cf-reset')) reset(t.closest('.cf'));
  });

  /* Prevlačenje za ručicu (miš i prst) i strelice na tastaturi */
  form.addEventListener('pointerdown', function (e) {
    var h = e.target.closest('.lhandle'); if (!h || e.button) return;
    e.preventDefault(); h.focus();
    var row = h.closest('.lrow'), rows = row.parentNode, moved = false, y = e.clientY, raf;
    row.classList.add('drag'); h.setPointerCapture(e.pointerId);
    function place() {
      each(rows.children, function (r) {
        if (r === row) return;
        var b = r.getBoundingClientRect(), mid = b.top + b.height / 2, after = row.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING;
        if (after && y > mid) { rows.insertBefore(r, row); moved = true; }
        else if (!after && y < mid && r.previousElementSibling !== row) { rows.insertBefore(row, r); moved = true; }
      });
    }
    function edge() { var d = y < 90 ? -9 : y > innerHeight - 150 ? 9 : 0; if (d) { scrollBy(0, d); place(); } raf = requestAnimationFrame(edge); }
    function move(ev) { y = ev.clientY; place(); }
    function up() {
      cancelAnimationFrame(raf); row.classList.remove('drag');
      h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up);
      if (moved) touch();
    }
    h.addEventListener('pointermove', move); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
    raf = requestAnimationFrame(edge);
  });
  form.addEventListener('keydown', function (e) {
    var h = e.target.closest('.lhandle'); if (!h || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault();
    var row = h.closest('.lrow'), o = e.key === 'ArrowUp' ? row.previousElementSibling : row.nextElementSibling;
    if (!o) return;
    if (e.key === 'ArrowUp') row.parentNode.insertBefore(o, row.nextElementSibling); else row.parentNode.insertBefore(o, row);
    touch();
  });

  /* ---- Vraćanje početnog ---- */
  async function reset(cf) {
    var list = cf.querySelector('.lblock'), img = cf.querySelector('.img-prev');
    if (img) {
      if (!(await window.adminConfirm('Vratiti početnu sliku? Tvoja slika se briše sa sajta odmah.', { ok: 'Vrati', danger: true }))) return;
      var fd = new FormData(); fd.append('action', 'reset'); fd.append('key', cf.getAttribute('data-key'));
      try {
        var r = await fetch('/api/admin/slika', { method: 'POST', body: fd });
        if (!r.ok || r.url.indexOf('msg=saved') === -1) throw new Error('x');
        img.style.backgroundImage = 'url("' + cf.getAttribute('data-def') + '")'; cf.classList.remove('changed'); window.adminToast('Vraćena je početna slika.', 'ok'); refresh();
      } catch (x) { window.adminToast('Nije uspelo. Proveri vezu i pokušaj ponovo.', 'err'); }
      return;
    }
    if (!(await window.adminConfirm(list ? 'Vratiti početnu listu? Važi tek kad sačuvaš izmene.' : 'Vratiti na početno? Važi tek kad sačuvaš izmene.', { ok: 'Vrati' }))) return;
    if (list) { var rows = list.querySelector('.lrows'); rows.textContent = ''; rows.appendChild(list.querySelector('.tpl-def').content.cloneNode(true)); }
    else if (cf.matches('.cf-toggle')) cf.querySelector('[type=checkbox]').checked = cf.getAttribute('data-def') === '1';
    else {
      cf.querySelector('[name]').value = cf.getAttribute('data-def');
      var ic = cf.querySelector('.ic-go'), n = cf.getAttribute('data-def');
      if (ic) { ic.querySelector('i').className = 'ti ti-' + (n || 'icons'); ic.querySelector('span').textContent = n ? 'Promeni ikonicu' : 'Izaberi ikonicu'; }
    }
    touch();
  }

  /* ---- Slanje: polja lista se imenuju po redosledu na ekranu ---- */
  function values(rows) { return JSON.stringify(Array.prototype.map.call(rows, function (r) { return Array.prototype.map.call(r.querySelectorAll('[data-sub]'), function (el) { return el.value.trim(); }); })); }
  form.addEventListener('submit', function (e) {
    var bad = null;
    each(form.querySelectorAll('.lblock .lrows'), function (rows) {
      each(Array.prototype.slice.call(rows.children), function (row) {
        if (!filled(row)) row.remove(); /* prazne stavke se ne čuvaju */
        else if (!row.querySelector('[data-first]').value.trim()) bad = bad || row;
      });
    });
    if (bad) {
      e.preventDefault();
      var d = bad.closest('details'); if (d) d.setAttribute('open', '');
      open(bad, true); var f = bad.querySelector('[data-first]'); f.focus();
      window.adminToast('Popuni polje „' + f.closest('label').querySelector('span').textContent + '“ ili obriši tu stavku.', 'err');
      return;
    }
    each(form.querySelectorAll('.lblock'), function (b) {
      var key = b.getAttribute('data-key'), rows = b.querySelectorAll('.lrows .lrow');
      each(rows, function (row, i) { each(row.querySelectorAll('[data-sub]'), function (el) { el.name = key + '__' + i + '__' + el.getAttribute('data-sub'); }); });
      var n = form.querySelector('input[name="' + key + '__n"]');
      if (!n) { n = document.createElement('input'); n.type = 'hidden'; n.name = key + '__n'; form.appendChild(n); }
      n.value = rows.length;
    });
  });
  form.addEventListener('admin:saved', function () {
    each(form.querySelectorAll('.cf:not(.cf-image)'), function (cf) {
      var l = cf.querySelector('.lblock'), diff;
      if (cf.matches('.cf-toggle')) diff = cf.querySelector('[type=checkbox]').checked !== (cf.getAttribute('data-def') === '1');
      else if (l) diff = values(l.querySelectorAll('.lrows .lrow')) !== values(l.querySelector('.tpl-def').content.querySelectorAll('.lrow'));
      else {
        var el = cf.querySelector('[name]'), def = cf.getAttribute('data-def'), v = el.value.trim();
        if (!v && !cf.matches('.cf-icon') && !el.placeholder.startsWith('Prazno')) el.value = v = def; /* prazno = početni tekst */
        diff = v !== def;
      }
      cf.classList.toggle('changed', diff);
    });
    var st = document.getElementById('qr-st'); /* stanje IPS QR koda posle čuvanja */
    if (st) fetch(location.href).then(function (r) { return r.text(); }).then(function (h) { var n = new DOMParser().parseFromString(h, 'text/html').getElementById('qr-st'); if (n) st.replaceWith(n); }).catch(function () { /* ostaje staro */ });
    refresh();
  });

  /* ---- Slike ---- */
  async function send(fields, blob, small) {
    var fd = new FormData(); for (var k in fields) fd.append(k, fields[k]);
    fd.append('file', blob, 'i'); if (small) fd.append('small', small, 's');
    var j = await (await fetch('/api/admin/slika', { method: 'POST', body: fd })).json();
    if (!j.ok) throw new Error('x');
    return j;
  }
  function logo(b, key) {
    b.querySelector('[data-sub]').value = key;
    var row = b.closest('.lrow');
    each([b.querySelector('.limg-prev'), row.querySelector('.lsum-img')], function (i) { if (!i) return; i.hidden = !key; if (key) i.src = '/slika/' + key; else i.removeAttribute('src'); });
    b.querySelector('.limg-clear').hidden = !key;
  }
  form.addEventListener('change', async function (e) {
    var el = e.target, f = el.files && el.files[0], st;
    if (!f) return;
    if (el.matches('.limg-file')) {
      var b = el.closest('.limg'); st = b.querySelector('.limg-st'); st.textContent = 'Otpremam…';
      try {
        var alpha = f.type === 'image/png' || f.type === 'image/webp';
        var j = await send({ action: 'logo' }, await window.adminBlob(await createImageBitmap(f, { imageOrientation: 'from-image' }), 400, alpha ? 'image/png' : 'image/jpeg', 0.85));
        logo(b, j.key); touch(); st.textContent = 'Spremno, još klikni „Sačuvaj izmene“.';
      } catch (x) { st.textContent = 'Nije uspelo (slika je prevelika ili nije dozvoljenog tipa).'; }
    } else if (el.matches('.img-file')) {
      var cf = el.closest('.cf'), go = cf.querySelector('.img-go'); st = cf.querySelector('.img-st');
      go.classList.add('busy'); go.disabled = true; st.textContent = 'Otpremam…';
      try {
        var blob = await window.adminImage(f, cf.hasAttribute('data-png'));
        await send({ action: 'upload', key: cf.getAttribute('data-key') }, blob, cf.hasAttribute('data-png') ? null : await window.adminSmall(f));
        cf.querySelector('.img-prev').style.backgroundImage = 'url("/slika/' + cf.getAttribute('data-key') + '?v=' + Date.now() + '")';
        cf.classList.add('changed'); st.textContent = 'Sačuvano, slika je na sajtu.'; window.adminToast('Slika je sačuvana.', 'ok'); refresh();
      } catch (x) { st.textContent = 'Nije uspelo. Probaj drugu sliku (JPEG, PNG ili WebP).'; window.adminToast('Slika nije sačuvana.', 'err'); }
      go.classList.remove('busy'); go.disabled = false;
    }
    el.value = '';
  });
})();

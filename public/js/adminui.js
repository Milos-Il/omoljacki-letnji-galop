/* Zajedničko ponašanje panela: potvrda brisanja (data-confirm), upozorenje o nesačuvanim izmenama (data-guard). */
(function () {
  if (window.__adminUi) return;
  window.__adminUi = true;

  /* ---- Potvrda ---- */
  var dlg;
  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'confirm';
    dlg.setAttribute('aria-labelledby', 'cf-t');
    dlg.innerHTML = '<div class="cf-ico"><i class="ti ti-alert-triangle" aria-hidden="true"></i></div><h2 id="cf-t"></h2><p class="cf-m"></p><div class="cf-act"><button type="button" class="btn sm cf-no">Otkaži</button><button type="button" class="btn sm cf-yes"></button></div>';
    document.body.appendChild(dlg);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close('no'); });
  }
  window.adminConfirm = function (msg, opts) {
    opts = opts || {};
    if (!dlg) build();
    var danger = opts.danger !== undefined ? opts.danger : /^Obri/i.test(msg);
    dlg.classList.toggle('danger', danger);
    dlg.querySelector('h2').textContent = opts.title || (danger ? 'Potvrda brisanja' : 'Potvrda');
    dlg.querySelector('.cf-m').textContent = msg;
    var yes = dlg.querySelector('.cf-yes');
    yes.textContent = opts.ok || (danger ? 'Obriši' : 'Potvrdi');
    yes.className = 'btn sm cf-yes ' + (danger ? 'red solid' : 'gold');
    return new Promise(function (resolve) {
      dlg.returnValue = '';
      var done = function () { dlg.removeEventListener('close', done); resolve(dlg.returnValue === 'yes'); };
      dlg.addEventListener('close', done);
      yes.onclick = function () { dlg.close('yes'); };
      dlg.querySelector('.cf-no').onclick = function () { dlg.close('no'); };
      dlg.showModal();
      dlg.querySelector('.cf-no').focus();
    });
  };

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button[data-confirm], a[data-confirm]');
    if (!b) return;
    if (b.__ok) { b.__ok = false; return; }
    // data-confirm-if="selektor": bez ijednog pogotka nema šta da se potvrdi, stranica sama javlja zašto.
    var need = b.getAttribute('data-confirm-if');
    if (need && !document.querySelector(need)) return;
    e.preventDefault(); e.stopPropagation();
    window.adminConfirm(b.getAttribute('data-confirm')).then(function (ok) { if (ok) { b.__ok = true; b.click(); } });
  }, true);
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (!f.getAttribute || !f.hasAttribute('data-confirm')) return;
    if (f.__ok) { f.__ok = false; return; }
    e.preventDefault(); e.stopImmediatePropagation();
    var sub = e.submitter;
    window.adminConfirm(f.getAttribute('data-confirm')).then(function (ok) {
      if (!ok) return;
      f.__ok = true;
      if (f.requestSubmit) f.requestSubmit(sub || undefined); else f.submit();
    });
  }, true);

  /* ---- Nesačuvane izmene: <form data-guard> ---- */
  /* Forma prestaje da bude „prljava" tek kad ajax sloj javi 'admin:saved' (uspeh). Neuspelo čuvanje je ostavlja prljavom,
     kao i izmene unete dok je čuvanje još trajalo. */
  var dirty = new WeakMap(), sent = new WeakMap(), rev = 0;
  function clean(f) { dirty.delete(f); f.classList.remove('is-dirty'); }
  document.addEventListener('input', function (e) {
    if (e.target.type === 'file') return; // fajlovi se šalju odmah, nisu deo forme
    var f = e.target.form || (e.target.closest && e.target.closest('form'));
    if (f && f.hasAttribute('data-guard')) { dirty.set(f, ++rev); f.classList.add('is-dirty'); }
  });
  window.addEventListener('submit', function (e) {
    var f = e.target;
    if (!dirty.has(f)) return;
    if (e.defaultPrevented) sent.set(f, dirty.get(f)); // šalje se u pozadini, čeka se ishod
    else clean(f); // obično slanje: pregledač napušta stranicu
  });
  document.addEventListener('admin:saved', function (e) {
    var f = e.target;
    if (dirty.has(f) && dirty.get(f) === sent.get(f)) clean(f);
  });
  function anyDirty() {
    var found = false;
    document.querySelectorAll('form[data-guard].is-dirty').forEach(function (f) { if (dirty.has(f) && document.contains(f)) found = true; });
    return found;
  }
  window.addEventListener('beforeunload', function (e) {
    if (anyDirty()) { e.preventDefault(); e.returnValue = ''; }
  });
  window.__adminDirty = anyDirty;
  window.__adminDirtyForms = function () { return Array.prototype.filter.call(document.querySelectorAll('form[data-guard].is-dirty'), function (f) { return dirty.has(f); }); };

  /* ---- Prozori: data-open="id", data-close, klik sa strane ---- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null;
    if (!t) return;
    var o = t.closest('[data-open]'), c = t.closest('dialog.modal [data-close]');
    if (o) { var d = document.getElementById(o.getAttribute('data-open')); if (d) d.showModal(); }
    else if (c) c.closest('dialog').close();
    else if (t.matches('dialog.modal')) t.close();
  });
  /* Zatvoren bez čuvanja: sledeći put se otvara sa sačuvanim podacima. */
  document.addEventListener('close', function (e) {
    if (e.target.matches && e.target.matches('dialog.modal')) e.target.querySelectorAll('form').forEach(function (f) { f.reset(); if (window.csSync) window.csSync(f); });
  }, true);

  /* ---- Priprema slike pre slanja: smanjivanje u pregledaču (Sadržaj i Trka) ---- */
  window.adminBlob = function (bmp, max, type, q) {
    var k = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
    var x = c.getContext('2d');
    if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
    x.drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise(function (r) { c.toBlob(r, type, q); });
  };
  /* Fotografija do 1,2 MB (JPEG) ili logo do 512 px (PNG sa providnom pozadinom) */
  window.adminImage = async function (f, png) {
    var bmp = await createImageBitmap(f, { imageOrientation: 'from-image' }), steps = png ? [[512, 1], [320, 1]] : [[1920, 0.82], [1700, 0.75], [1500, 0.68], [1300, 0.62], [1100, 0.58]];
    for (var i = 0; i < steps.length; i++) {
      var blob = await window.adminBlob(bmp, steps[i][0], png ? 'image/png' : 'image/jpeg', steps[i][1]);
      if (blob && blob.size <= 1200000) return blob;
    }
    throw new Error('prevelika');
  };

  /* Ista fotografija širine do 1000 px, za telefone */
  window.adminSmall = async function (f) {
    var bmp = await createImageBitmap(f, { imageOrientation: 'from-image' });
    return window.adminBlob(bmp, Math.min(1, 1000 / bmp.width) * Math.max(bmp.width, bmp.height), 'image/jpeg', 0.74);
  };

  /* ---- Gore desno: zvonce i meni korisnika (data-pop="id") ---- */
  function pop(b, on) { b.setAttribute('aria-expanded', String(on)); document.getElementById(b.getAttribute('data-pop')).hidden = !on; }
  function popOpen() { return document.querySelector('[data-pop][aria-expanded="true"]'); }
  /* Tačkica: aktivnosti novije od poslednjeg otvaranja zvonca u ovom pregledaču */
  function news(seen) {
    var dot = document.getElementById('nt-dot'), at = Array.prototype.map.call(document.querySelectorAll('#nt-list li[data-at]'), function (l) { return l.getAttribute('data-at'); }), last = '';
    if (!dot) return;
    try { if (seen && at[0]) localStorage.setItem('nt-seen', at[0]); last = localStorage.getItem('nt-seen') || ''; } catch (x) { /* bez pamćenja */ }
    var n = 0;
    document.querySelectorAll('#nt-list li[data-at]').forEach(function (l) { var f = l.getAttribute('data-at') > last; if (f) n++; if (!seen) l.classList.toggle('fresh', f); });
    dot.hidden = !n; dot.parentNode.setAttribute('aria-label', 'Poslednje aktivnosti' + (n ? ', ima novih' : ''));
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-pop]'), o = popOpen();
    if (o && o !== b && !document.getElementById(o.getAttribute('data-pop')).contains(e.target)) pop(o, false);
    if (b) { var on = b !== o; if (on && b.getAttribute('data-pop') === 'nt') { news(false); news(true); } pop(b, on); }
    else if (o && e.target.closest && e.target.closest('.ub-pop a')) pop(o, false);
  });
  document.addEventListener('keydown', function (e) { var o = popOpen(); if (e.key === 'Escape' && o) { pop(o, false); o.focus(); } });
  news(false); document.addEventListener('admin:swapped', function () { news(false); });

  /* ---- Lozinke: prikaz i predlog ---- */
  function eye(id, on) {
    var i = document.getElementById(id), b = document.querySelector('[data-eye="' + id + '"]');
    i.type = on ? 'text' : 'password'; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Sakrij lozinku' : 'Prikaži lozinku');
    b.firstElementChild.className = 'ti ti-' + (on ? 'eye-off' : 'eye');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-eye], [data-suggest]'); if (!b) return;
    var id = b.getAttribute('data-eye'), to = b.getAttribute('data-suggest');
    if (id) { eye(id, document.getElementById(id).type === 'password'); return; }
    /* 14 znakova bez onih koji se lako pomešaju (0/O, 1/l/I) */
    var A = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', out = '', r = new Uint32Array(14);
    crypto.getRandomValues(r); r.forEach(function (x) { out += A[x % A.length]; });
    document.getElementById(to).value = out; eye(to, true); document.getElementById(to).select();
  });
  /* Pre slanja i pri zatvaranju prozora lozinka se opet sakriva */
  function hideAll(root) { root.querySelectorAll('[data-eye]').forEach(function (b) { eye(b.getAttribute('data-eye'), false); }); }
  document.addEventListener('submit', function (e) { if (e.target.querySelectorAll) hideAll(e.target); }, true);
  document.addEventListener('close', function (e) { if (e.target.matches && e.target.matches('dialog.modal')) hideAll(e.target); }, true);

  /* ---- Sekcije (.sec): na telefonu se otvaraju i zatvaraju, na desktopu su uvek otvorene ---- */
  var phone = window.matchMedia('(max-width: 820px)'), KEY = 'sec:' + location.pathname, state = {};
  try { state = JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch (x) { /* bez pamćenja */ }
  function secSet(s, open, save) {
    s.classList.toggle('closed', !open);
    if (save) { state[s.id] = open; try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (x) { /* bez pamćenja */ } }
    s.querySelector('.sec-h button').setAttribute('aria-expanded', String(open || !phone.matches));
  }
  function secInit() {
    document.querySelectorAll('.sec').forEach(function (s) {
      if (!s.querySelector('.sec-h button')) return;
      secSet(s, s.id in state ? state[s.id] : !s.classList.contains('closed'));
      s.querySelector('.sec-h button').tabIndex = phone.matches ? 0 : -1;
    });
  }
  function secHash() {
    var s = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (s && s.classList.contains('sec')) { secSet(s, true, true); s.scrollIntoView(); }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.sec-h button');
    if (b && phone.matches) { var s = b.closest('.sec'); secSet(s, s.classList.contains('closed'), true); }
  });
  secInit(); secHash();
  phone.addEventListener('change', secInit);
  document.addEventListener('admin:swapped', secInit);
  window.addEventListener('hashchange', secHash);
})();

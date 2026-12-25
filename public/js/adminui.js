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
    yes.className = 'btn sm cf-yes ' + (danger ? 'red solid' : 'dark');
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
  var dirty = new WeakSet();
  document.addEventListener('input', function (e) {
    var f = e.target.form || (e.target.closest && e.target.closest('form'));
    if (f && f.hasAttribute('data-guard')) { dirty.add(f); f.classList.add('is-dirty'); }
  });
  document.addEventListener('submit', function (e) { dirty.delete(e.target); }, true);
  function anyDirty() {
    var found = false;
    document.querySelectorAll('form[data-guard].is-dirty').forEach(function (f) { if (dirty.has(f) && document.contains(f)) found = true; });
    return found;
  }
  window.addEventListener('beforeunload', function (e) {
    if (anyDirty()) { e.preventDefault(); e.returnValue = ''; }
  });
  window.__adminDirty = anyDirty;
})();

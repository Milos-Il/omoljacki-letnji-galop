/* Animacije dashboarda: padajući meni, mobilni meni, prozor, prelazi između strana. */
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mobile = function () { return true; }; /* podmeni je uvek u toku sadržaja (ne lebdi) */

  /* Meni "Sadržaj": animirano otvaranje i zatvaranje */
  function ddOpen(d) {
    var m = d.querySelector('.dd-menu, .ui-acc-body');
    d.__closing = false;
    if (m && m.__a) m.__a.cancel();
    d.setAttribute('open', '');
    if (!m || reduce || !m.animate) return;
    var kf;
    if (mobile()) {
      var h = m.scrollHeight;
      kf = [{ height: '0px', opacity: 0, marginTop: '0px', marginBottom: '0px' }, { height: h + 'px', opacity: 1 }];
    } else kf = [{ opacity: 0, transform: 'translateY(-8px) scale(.97)' }, { opacity: 1, transform: 'none' }];
    m.style.overflow = 'hidden';
    m.__a = m.animate(kf, { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
    m.__a.onfinish = m.__a.oncancel = function () { m.style.overflow = ''; };
  }
  function ddClose(d) {
    if (!d.hasAttribute('open') || d.__closing) return;
    var m = d.querySelector('.dd-menu, .ui-acc-body');
    if (!m || reduce || !m.animate) { d.removeAttribute('open'); return; }
    if (m.__a) m.__a.cancel();
    d.__closing = true;
    var kf = mobile()
      ? [{ height: m.scrollHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0, marginTop: '0px', marginBottom: '0px' }]
      : [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-8px) scale(.97)' }];
    m.style.overflow = 'hidden';
    m.__a = m.animate(kf, { duration: 160, easing: 'ease-in' });
    m.__a.onfinish = function () { d.__closing = false; d.removeAttribute('open'); m.style.overflow = ''; };
    m.__a.oncancel = function () { m.style.overflow = ''; };
  }
  document.addEventListener('click', function (e) {
    var s = e.target.closest && e.target.closest('details.dd > summary, details.ui-acc > summary');
    if (s) {
      e.preventDefault();
      var d = s.parentNode;
      if (d.hasAttribute('open') && !d.__closing) ddClose(d); else ddOpen(d);
      return;
    }
    document.querySelectorAll('details.dd[open]').forEach(function (d) { if (!d.contains(e.target)) ddClose(d); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') document.querySelectorAll('details.dd[open]').forEach(ddClose);
  });

  /* Prozori: animirano zatvaranje (dugme, klik van prozora, Escape) */
  var origClose = HTMLDialogElement.prototype.close;
  HTMLDialogElement.prototype.close = function (rv) {
    var d = this;
    if (!d.open || d.__closing || reduce) { d.__closing = false; return origClose.call(d, rv); }
    d.__closing = true;
    d.classList.add('closing');
    var done = false;
    function fin() {
      if (done) return; done = true;
      d.classList.remove('closing'); d.__closing = false;
      origClose.call(d, rv);
    }
    d.addEventListener('animationend', function h(ev) { if (ev.target === d) { d.removeEventListener('animationend', h); fin(); } });
    setTimeout(fin, 320);
  };
  document.addEventListener('cancel', function (e) {
    var d = e.target;
    if (d && d.tagName === 'DIALOG') { e.preventDefault(); d.close(); }
  }, true);

  /* Prelaz pri odlasku na drugu stranu dashboarda */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || reduce) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target || a.hasAttribute('download') || a.closest('dialog')) return;
    var u;
    try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (u.origin !== location.origin || u.pathname.indexOf('/dashboard') !== 0) return;
    if (u.pathname === location.pathname && u.search === location.search) return;
    e.preventDefault();
    document.body.classList.add('leaving');
    setTimeout(function () { location.href = u.href; }, 140);
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted) document.body.classList.remove('leaving'); });
})();

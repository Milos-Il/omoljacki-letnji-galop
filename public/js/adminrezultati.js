/* Rezultati: nova trka sa „deč“ ili „dec“ u nazivu predlaže isključena imena, dok korisnik sam ne dirne prekidač. */
(function () {
  if (window.__rezultati) return; window.__rezultati = true;
  document.addEventListener('change', function (e) { if (e.target.name === 'names') e.target.setAttribute('data-hand', ''); });
  document.addEventListener('input', function (e) {
    var f = e.target.name === 'name' && e.target.closest('[data-race-form]'); if (!f) return;
    var c = f.querySelector('[name=names]');
    if (!c.hasAttribute('data-hand')) c.checked = !/de[čc]|деч/i.test(e.target.value);
  });
})();

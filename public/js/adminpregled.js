/* Pregled prijava: odbrojavanje do starta i linijski grafikon „Dinamika prijava“ (sopstveni SVG, bez biblioteka). */
(function () {
  var NS = 'http://www.w3.org/2000/svg', DAY = 86400000;
  var WD = ['Ned', 'Pon', 'Uto', 'Sre', 'Čet', 'Pet', 'Sub'];
  function el(p, n, a, t) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; p.appendChild(e); return e; }
  function utc(s) { return Date.parse(s + 'T00:00:00Z'); }
  function iso(t) { return new Date(t).toISOString().slice(0, 10); }
  function dm(t) { var d = new Date(t); return d.getUTCDate() + '.' + (d.getUTCMonth() + 1) + '.'; }

  function series(box, period) {
    var days = JSON.parse(box.getAttribute('data-days')), today = utc(box.getAttribute('data-today'));
    var keys = Object.keys(days).sort(), first = utc(keys[0]);
    var from = period ? today - (period - 1) * DAY : Math.min(first, today - 6 * DAY), sum = 0, out = [];
    keys.forEach(function (k) { if (utc(k) < from) sum += days[k]; });
    for (var t = from; t <= today; t += DAY) { var n = days[iso(t)] || 0; sum += n; out.push({ t: t, n: n, y: sum }); }
    return out;
  }

  function draw(box, period) {
    var W = Math.floor(box.clientWidth), H = 210;
    if (!W) return;
    var d = series(box, period), max = d[d.length - 1].y;
    var step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].filter(function (s) { return max / s <= 4; })[0] || Math.ceil(max / 4);
    var top = Math.max(step, Math.ceil(max / step) * step), L = 12 + String(top).length * 8, R = 14, T = 10, B = 28;
    var x = function (i) { return L + (d.length < 2 ? 0 : i * (W - L - R) / (d.length - 1)); }, y = function (v) { return T + (H - T - B) * (1 - v / top); };
    box.textContent = '';
    var added = d.reduce(function (s, p) { return s + p.n; }, 0);
    var svg = el(box, 'svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, role: 'img', tabindex: 0, 'aria-label': 'Ukupan broj prijava od ' + dm(d[0].t) + ' do ' + dm(d[d.length - 1].t) + ': ' + max + ', novih u periodu ' + added + '. Strelicama levo i desno čitaš dan po dan.' });
    for (var v = 0; v <= top; v += step) {
      el(svg, 'line', { x1: L, x2: W - R, y1: y(v), y2: y(v), 'class': 'grid' });
      el(svg, 'text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end' }, v);
    }
    var every = Math.max(1, Math.ceil(d.length / Math.min(7, Math.floor((W - L) / 52))));
    d.forEach(function (p, i) {
      if ((d.length - 1 - i) % every) return;
      el(svg, 'text', { x: x(i), y: H - 8, 'text-anchor': i === d.length - 1 && d.length > 1 ? 'end' : i === 0 ? 'start' : 'middle' }, d.length <= 7 ? WD[new Date(p.t).getUTCDay()] : dm(p.t));
    });
    var line = d.map(function (p, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.y).toFixed(1); }).join('');
    el(svg, 'path', { d: line + 'L' + x(d.length - 1) + ' ' + y(0) + 'L' + x(0) + ' ' + y(0) + 'Z', 'class': 'area' });
    el(svg, 'path', { d: line, 'class': 'ln' });
    if (d.length <= 7) d.forEach(function (p, i) { el(svg, 'circle', { cx: x(i), cy: y(p.y), r: 4, 'class': 'pt' }); });

    var cross = el(svg, 'line', { y1: T, y2: H - B, 'class': 'cross', visibility: 'hidden' }), dot = el(svg, 'circle', { r: 5.5, 'class': 'pt on', visibility: 'hidden' });
    var tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; tip.setAttribute('role', 'status'); box.appendChild(tip);
    var cur = -1;
    function show(i) {
      cur = Math.max(0, Math.min(d.length - 1, i));
      var p = d[cur], X = x(cur);
      cross.setAttribute('x1', X); cross.setAttribute('x2', X); dot.setAttribute('cx', X); dot.setAttribute('cy', y(p.y));
      cross.setAttribute('visibility', 'visible'); dot.setAttribute('visibility', 'visible');
      tip.innerHTML = ''; tip.hidden = false;
      var b = document.createElement('b'); b.textContent = 'Ukupno ' + p.y; tip.appendChild(b);
      tip.appendChild(document.createTextNode(WD[new Date(p.t).getUTCDay()] + ' ' + dm(p.t) + ' · novih ' + p.n));
      tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, X - tip.offsetWidth / 2)) + 'px';
      tip.style.top = Math.max(0, y(p.y) - tip.offsetHeight - 14) + 'px';
    }
    function hide() { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden'); }
    svg.addEventListener('pointermove', function (e) { show(Math.round((e.clientX - svg.getBoundingClientRect().left - L) / ((W - L - R) / Math.max(1, d.length - 1)))); });
    svg.addEventListener('pointerdown', function (e) { show(Math.round((e.clientX - svg.getBoundingClientRect().left - L) / ((W - L - R) / Math.max(1, d.length - 1)))); });
    svg.addEventListener('pointerleave', hide);
    svg.addEventListener('focus', function () { if (svg.matches(':focus-visible')) show(d.length - 1); });
    svg.addEventListener('blur', hide);
    svg.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); show(cur + (e.key === 'ArrowLeft' ? -1 : 1)); } });
  }

  var ro;
  /* Poziva se pri učitavanju i posle svake zamene sadržaja strane. Izabrani period se pamti. */
  window.adminPregled = function () {
    var box = document.getElementById('dyn'), sel = document.getElementById('dyn-period');
    if (ro) ro.disconnect();
    if (!box || !sel) return;
    if (window.__dynPeriod) { sel.value = window.__dynPeriod; if (window.csSync) window.csSync(sel.parentNode); }
    var last = 0, go = function () { last = box.clientWidth; draw(box, Number(sel.value)); };
    sel.addEventListener('change', function () { window.__dynPeriod = sel.value; go(); });
    go();
    if (window.ResizeObserver) { ro = new ResizeObserver(function () { if (box.clientWidth !== last) go(); }); ro.observe(box); }
  };
  function tick() {
    var c = document.getElementById('cd');
    if (!c) return;
    var s = Math.max(0, Math.floor((new Date(c.getAttribute('data-date')).getTime() - Date.now()) / 1000));
    [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach(function (v, i) { c.querySelectorAll('b')[i].textContent = (v < 10 ? '0' : '') + v; });
  }
  window.adminPregled(); tick(); setInterval(tick, 1000);
})();

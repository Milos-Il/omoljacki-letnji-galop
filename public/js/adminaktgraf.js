/* Grafikon „Pregled aktivnosti“: do 7 dana dva stubića po danu, duže od toga dve linije. Sopstveni SVG, bez biblioteka. */
(function () {
  var card = document.getElementById('ag'); if (!card) return;
  var NS = 'http://www.w3.org/2000/svg', DAY = 86400000, KEY = 'ak-graf';
  var WD = ['Ned', 'Pon', 'Uto', 'Sre', 'Čet', 'Pet', 'Sub'], MON = ['januar', 'februar', 'mart', 'april', 'maj', 'jun', 'jul', 'avgust', 'septembar', 'oktobar', 'novembar', 'decembar'];
  var $ = function (id) { return document.getElementById(id); }, box = $('ag-box'), dates = $('ag-dates'), od = $('ag-od'), doo = $('ag-do'), per = card.querySelectorAll('.ag-per button'), leg = card.querySelectorAll('.ag-leg button');
  var data = JSON.parse(card.getAttribute('data-json')), on = [true, true], cur = -1, api = null, touch = false, seq = 0, timer;
  function el(p, n, a, t) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; p.appendChild(e); return e; }
  function add(p, tag, cls, t) { var e = document.createElement(tag); if (cls) e.className = cls; if (t != null) e.textContent = t; p.appendChild(e); return e; }
  function utc(s) { return Date.parse(s + 'T00:00:00Z'); }
  function iso(t) { return new Date(t).toISOString().slice(0, 10); }
  function full(t, y) { var d = new Date(t); return d.getUTCDate() + '. ' + MON[d.getUTCMonth()] + (y ? ' ' + d.getUTCFullYear() + '.' : ''); }
  function short(t) { var d = new Date(t); return d.getUTCDate() + '. ' + MON[d.getUTCMonth()].slice(0, 3); }

  /* ok = za taj dan postoji evidencija */
  function points() {
    var out = [];
    for (var t = utc(data.from), end = utc(data.to); t <= end; t += DAY) { var k = iso(t), v = data.days[k] || [0, 0]; out.push({ t: t, day: k, v: v, sum: v[0] + v[1], ok: k >= data.start }); }
    return out;
  }

  function draw() {
    var W = Math.floor(box.clientWidth), H = W < 480 ? 200 : 220; if (!W) return;
    var d = points(), all = [0, 0], years = data.from.slice(0, 4) !== data.to.slice(0, 4);
    d.forEach(function (p) { all[0] += p.v[0]; all[1] += p.v[1]; });
    $('ag-all').textContent = all[0] + all[1]; $('ag-reg').textContent = all[0];
    var note = $('ag-note'); note.hidden = data.from >= data.start; note.textContent = 'Evidencija postoji od ' + data.start.split('-').reverse().map(Number).join('.') + '. Za ranije dane nema podataka.';
    box.textContent = ''; api = null; cur = -1;
    if (!(all[0] + all[1])) { var e = add(box, 'div', 'ag-empty'); add(e, 'i', 'ti ti-chart-bar').setAttribute('aria-hidden', 'true'); add(e, 'p', '', 'Nema aktivnosti u izabranom periodu.'); return; }

    var max = 1; d.forEach(function (p) { [0, 1].forEach(function (s) { if (on[s]) max = Math.max(max, p.v[s]); }); });
    var step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].filter(function (s) { return max / s <= 4; })[0] || Math.ceil(max / 4), top = Math.ceil(max / step) * step;
    var bars = d.length <= 7, L = 12 + String(top).length * 8, R = bars ? 0 : 14, T = 10, B = bars ? 42 : 28, slot = (W - L - R) / d.length;
    var x = bars ? function (i) { return L + slot * (i + .5); } : function (i) { return L + i * (W - L - R) / (d.length - 1); }, y = function (v) { return T + (H - T - B) * (1 - v / top); };
    var wrap = add(box, 'div', 'ag-plot'), at = { tabindex: 0, role: 'slider', 'aria-label': 'Aktivnosti po danima', 'aria-describedby': 'ag-help', 'aria-valuemin': 1, 'aria-valuemax': d.length, 'aria-valuenow': d.length };
    for (var k in at) wrap.setAttribute(k, at[k]);
    var svg = el(wrap, 'svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true' });
    var band = bars ? el(svg, 'rect', { y: T, width: slot, height: H - T - B, rx: 8, 'class': 'band', visibility: 'hidden' }) : null;
    for (var v = 0; v <= top; v += step) { el(svg, 'line', { x1: L, x2: W, y1: y(v), y2: y(v), 'class': v ? 'grid' : 'base' }); el(svg, 'text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end' }, v); }

    var cross, dots = [];
    if (bars) {
      var bw = Math.max(5, Math.min(16, Math.floor(slot * .2))), g = 3;
      d.forEach(function (p, i) {
        el(svg, 'text', { x: x(i), y: H - 23, 'text-anchor': 'middle', 'class': 'wd' }, WD[new Date(p.t).getUTCDay()]);
        el(svg, 'text', { x: x(i), y: H - 7, 'text-anchor': 'middle' }, slot < 44 ? new Date(p.t).getUTCDate() + '.' : short(p.t));
        [0, 1].forEach(function (s) {
          if (!on[s] || !p.v[s]) return;
          var h = Math.max(3, y(0) - y(p.v[s])), r = Math.min(4, h, bw / 2), l = on[0] && on[1] ? x(i) + (s ? g / 2 : -g / 2 - bw) : x(i) - bw / 2, b = y(0), u = b - h;
          el(svg, 'path', { d: 'M' + l + ' ' + b + 'V' + (u + r) + 'Q' + l + ' ' + u + ' ' + (l + r) + ' ' + u + 'H' + (l + bw - r) + 'Q' + (l + bw) + ' ' + u + ' ' + (l + bw) + ' ' + (u + r) + 'V' + b + 'Z', 'class': 'bar s' + s });
        });
      });
    } else {
      var every = Math.max(1, Math.ceil(d.length / Math.max(2, Math.min(7, Math.floor((W - L) / 62)))));
      d.forEach(function (p, i) { if (!((d.length - 1 - i) % every)) el(svg, 'text', { x: x(i), y: H - 8, 'text-anchor': i === d.length - 1 ? 'end' : x(i) - L < 20 ? 'start' : 'middle' }, short(p.t)); });
      cross = el(svg, 'line', { y1: T, y2: H - B, 'class': 'cross', visibility: 'hidden' });
      [1, 0].forEach(function (s) {
        if (!on[s]) return;
        var pts = d.map(function (p, i) { return p.ok ? x(i).toFixed(1) + ' ' + y(p.v[s]).toFixed(1) : ''; }).filter(Boolean);
        if (pts.length > 1) el(svg, 'path', { d: 'M' + pts.join('L'), 'class': 'line s' + s });
        else el(svg, 'circle', { cx: pts[0].split(' ')[0], cy: pts[0].split(' ')[1], r: 3.5, 'class': 'one s' + s }); /* evidencija ima samo jedan dan */
        dots[s] = el(svg, 'circle', { r: 5, 'class': 'dot s' + s, visibility: 'hidden' });
      });
    }

    var tip = add(box, 'div', 'ag-tip'); tip.hidden = true;
    tip.addEventListener('click', function (e) { if (e.target.tagName !== 'BUTTON') hide(); }); /* na telefonu pokriva dugmad perioda */
    function show(i) {
      i = Math.max(0, Math.min(d.length - 1, i)); if (i === cur && !tip.hidden) return; cur = i;
      var p = d[i], X = x(i), head = full(p.t, years);
      if (band) { band.setAttribute('x', X - slot / 2); band.setAttribute('visibility', 'visible'); }
      if (cross) { cross.setAttribute('x1', X); cross.setAttribute('x2', X); cross.setAttribute('visibility', 'visible'); }
      dots.forEach(function (c, s) { c.setAttribute('cx', X); c.setAttribute('cy', y(p.v[s])); c.setAttribute('visibility', p.ok ? 'visible' : 'hidden'); });
      wrap.setAttribute('aria-valuenow', i + 1);
      wrap.setAttribute('aria-valuetext', head + (p.ok ? ': prijave ' + p.v[0] + ', ostale aktivnosti ' + p.v[1] + ', ukupno ' + p.sum : ': nema evidencije'));
      tip.textContent = ''; tip.hidden = false; add(tip, 'b', '', head);
      if (p.ok) {
        [['Prijave', p.v[0], 's0'], ['Ostale aktivnosti', p.v[1], 's1'], ['Ukupno', p.sum, 'tot']].forEach(function (r) { var w = add(tip, 'div', r[2]); add(w, 'span', '', r[0]); add(w, 'strong', '', r[1]); });
        if (touch && p.sum) { var go = add(tip, 'button', '', 'Prikaži aktivnosti'); go.type = 'button'; go.addEventListener('click', function () { pick(p.day); }); }
      } else add(tip, 'div', 'no', 'Nema evidencije');
      tip.classList.toggle('touch', touch);
      /* Pored dana ako ima mesta, inače iznad; uvek unutar kartice. */
      var w = tip.offsetWidth, h = tip.offsetHeight, off = bars ? slot / 2 + 4 : 14, l = X + off, t2 = T;
      if (l + w > W) l = X - off - w;
      if (touch && W < 480) { l = Math.max(0, Math.min(W - w, X - w / 2)); t2 = 40 - h; } /* prst: stubići ispod ostaju slobodni za sledeći dodir */
      else if (l < 0) { l = Math.max(0, Math.min(W - w, X - w / 2)); t2 = Math.max(-84, y(Math.max(on[0] ? p.v[0] : 0, on[1] ? p.v[1] : 0)) - h - 10); }
      tip.style.left = l + 'px'; tip.style.top = t2 + 'px';
    }
    function hide() { tip.hidden = true; cur = -1; [band, cross].concat(dots).forEach(function (n) { if (n) n.setAttribute('visibility', 'hidden'); }); }
    function idx(e) { var px = e.clientX - svg.getBoundingClientRect().left - L; return bars ? Math.floor(px / slot) : Math.round(px / ((W - L - R) / (d.length - 1))); }
    api = { hide: hide, show: show };
    wrap.addEventListener('pointerdown', function (e) { touch = e.pointerType !== 'mouse'; if (touch) { cur = -1; show(idx(e)); } });
    wrap.addEventListener('pointermove', function (e) { touch = e.pointerType !== 'mouse'; show(idx(e)); });
    wrap.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !touch) hide(); });
    wrap.addEventListener('click', function (e) { if (touch) return; var p = d[Math.max(0, Math.min(d.length - 1, idx(e)))]; if (p.ok) pick(p.day); });
    wrap.addEventListener('focus', function () { if (wrap.matches(':focus-visible') && !touch) show(d.length - 1); });
    wrap.addEventListener('blur', function () { if (!touch) hide(); });
    wrap.addEventListener('keydown', function (e) {
      var to = { ArrowLeft: cur - 1, ArrowDown: cur - 1, ArrowRight: cur + 1, ArrowUp: cur + 1, Home: 0, End: d.length - 1 }[e.key]; touch = false;
      if (to != null) { e.preventDefault(); show(cur < 0 ? d.length - 1 : to); }
      else if (e.key === 'Enter' && cur >= 0 && d[cur].ok) { e.preventDefault(); pick(d[cur].day); }
    });
  }
  function pick(day) { if (api) api.hide(); if (window.akDay) window.akDay(day); }
  document.addEventListener('pointerdown', function (e) { if (api && !e.target.closest('#ag-box')) api.hide(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && api && box.querySelector('.ag-tip:not([hidden])')) { api.hide(); e.stopImmediatePropagation(); } }, true);

  leg.forEach(function (b) { b.addEventListener('click', function () { var s = Number(b.getAttribute('data-s')); on[s] = !on[s]; b.setAttribute('aria-pressed', String(on[s])); draw(); }); });

  /* ---- Period (pamti se dok je kartica pregledača otvorena) ---- */
  function mark(p) { per.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-p') === p)); }); }
  function open(v) { dates.hidden = !v; per[2].setAttribute('aria-expanded', String(v)); }
  async function load(p) {
    clearTimeout(timer); var my = ++seq, q = 'p=' + p + (p === 'raz' ? '&od=' + od.value + '&do=' + doo.value : ''); box.classList.add('loading');
    try {
      var r = await fetch('/api/admin/aktivnosti-pregled?' + q, { credentials: 'same-origin' });
      if (my !== seq) return;
      if (r.redirected) { location.reload(); return; }
      if (!r.ok) throw new Error('x');
      var j = await r.json(); if (my !== seq) return;
      data = j; mark(p); draw();
      try { sessionStorage.setItem(KEY, JSON.stringify([p, od.value, doo.value])); } catch (x) { /* bez pamćenja */ }
    } catch (x) { if (my === seq) window.adminToast('Grafikon nije učitan. Proveri vezu.', 'err'); } finally { if (my === seq) box.classList.remove('loading'); }
  }
  per.forEach(function (b) {
    b.addEventListener('click', function () {
      var p = b.getAttribute('data-p'); if (p !== 'raz') { open(false); load(p); return; }
      if (!dates.hidden) { open(false); return; }
      if (!od.value) { od.value = data.from; doo.value = data.to; } open(true); od.focus();
    });
  });
  [od, doo].forEach(function (i) { i.addEventListener('change', function () { if (!od.value || !doo.value || od.value < '2000' || doo.value < '2000') return; clearTimeout(timer); timer = setTimeout(function () { load('raz'); }, 350); }); });

  var last = 0, saved = null;
  function size() { if (box.clientWidth !== last) { last = box.clientWidth; draw(); } }
  size(); if (window.ResizeObserver) new ResizeObserver(size).observe(box);
  try { saved = JSON.parse(sessionStorage.getItem(KEY)); } catch (x) { /* prazno */ }
  if (saved && saved[0] !== '7') { od.value = saved[1] || ''; doo.value = saved[2] || ''; if (saved[0] === 'raz') open(true); load(saved[0]); }
})();

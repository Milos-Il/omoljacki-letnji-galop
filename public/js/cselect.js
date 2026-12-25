/* Sopstvena padajuća lista: zamenjuje izgled <select>, a sam <select> ostaje u obrascu (vrednost, validacija, change događaj). */
(function () {
  if (window.__csInit) return;
  window.__csInit = true;

  var openCs = null;
  var uid = 0;

  function items(select) {
    var out = [];
    Array.prototype.forEach.call(select.children, function (ch) {
      if (ch.tagName === 'OPTGROUP') {
        out.push({ group: ch.label });
        Array.prototype.forEach.call(ch.children, function (o) { out.push({ opt: o, disabled: o.disabled || ch.disabled }); });
      } else if (ch.tagName === 'OPTION') out.push({ opt: ch, disabled: ch.disabled });
    });
    return out;
  }

  function enhance(select) {
    if (select.__cs || select.multiple || select.size > 1) return;
    var id = 'cs' + ++uid;
    var wrap = document.createElement('div');
    wrap.className = 'cs';
    if (select.style.width) wrap.style.width = select.style.width;
    if (select.style.maxWidth) wrap.style.maxWidth = select.style.maxWidth;
    select.parentNode.insertBefore(wrap, select);
    wrap.appendChild(select);
    select.classList.add('cs-native');
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cs-btn';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', id + '-list');
    var lab = select.id && document.querySelector('label[for="' + select.id + '"]');
    if (lab) { if (!lab.id) lab.id = id + '-lab'; btn.setAttribute('aria-labelledby', lab.id); }
    else if (select.getAttribute('aria-label')) btn.setAttribute('aria-label', select.getAttribute('aria-label'));
    btn.innerHTML = '<span class="cs-val"></span><svg class="cs-arrow" width="12" height="8" viewBox="0 0 14 9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 1.5l6 6 6-6"/></svg>';
    wrap.appendChild(btn);

    var list = document.createElement('ul');
    list.className = 'cs-list';
    list.id = id + '-list';
    list.setAttribute('role', 'listbox');
    list.hidden = true;

    var state = { select: select, wrap: wrap, btn: btn, list: list, active: -1, rows: [], typed: '', typedAt: 0 };
    select.__cs = state;

    function label() {
      var o = select.options[select.selectedIndex];
      btn.querySelector('.cs-val').textContent = o ? o.text : '';
      wrap.classList.toggle('cs-empty', !!o && o.value === '');
      wrap.classList.toggle('cs-disabled', select.disabled);
      btn.disabled = select.disabled;
    }
    function build() {
      list.innerHTML = '';
      state.rows = [];
      items(select).forEach(function (it) {
        var li = document.createElement('li');
        if (it.group !== undefined) {
          li.className = 'cs-group'; li.setAttribute('role', 'presentation'); li.textContent = it.group;
        } else {
          li.className = 'cs-opt' + (it.disabled ? ' cs-dis' : '');
          li.setAttribute('role', 'option');
          li.id = id + '-o' + state.rows.length;
          li.setAttribute('aria-selected', it.opt.selected ? 'true' : 'false');
          if (it.disabled) li.setAttribute('aria-disabled', 'true');
          li.innerHTML = '<span></span><svg class="cs-tick" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 7.5l3 3 6-7"/></svg>';
          li.firstChild.textContent = it.opt.text;
          li.__opt = it.opt;
          state.rows.push(li);
        }
        list.appendChild(li);
      });
      var fade = document.createElement('li');
      fade.className = 'cs-fade'; fade.setAttribute('aria-hidden', 'true'); fade.setAttribute('role', 'presentation');
      list.appendChild(fade);
    }
    function fadeUpd() {
      list.classList.toggle('cs-more', list.scrollTop + list.clientHeight < list.scrollHeight - 4);
    }
    list.addEventListener('scroll', fadeUpd);
    function setActive(i, scroll) {
      state.active = i;
      state.rows.forEach(function (r, k) { r.classList.toggle('cs-act', k === i); });
      if (i >= 0 && state.rows[i]) {
        btn.setAttribute('aria-activedescendant', state.rows[i].id);
        if (scroll !== false) {
          var r = state.rows[i], t = r.offsetTop, b = t + r.offsetHeight;
          if (t < list.scrollTop) list.scrollTop = t - 6;
          else if (b > list.scrollTop + list.clientHeight) list.scrollTop = b - list.clientHeight + 6;
        }
      } else btn.removeAttribute('aria-activedescendant');
    }
    function pos() {
      var r = btn.getBoundingClientRect();
      var below = window.innerHeight - r.bottom, above = r.top;
      list.style.minWidth = r.width + 'px';
      list.style.left = r.left + 'px';
      var h = Math.min(list.scrollHeight, 280);
      var up = below < h + 16 && above > below;
      list.style.maxHeight = Math.max(120, Math.min(280, (up ? above : below) - 16)) + 'px';
      if (up) { list.style.top = 'auto'; list.style.bottom = (window.innerHeight - r.top + 6) + 'px'; list.classList.add('cs-up'); }
      else { list.style.bottom = 'auto'; list.style.top = (r.bottom + 6) + 'px'; list.classList.remove('cs-up'); }
    }
    function open() {
      if (select.disabled || openCs === state) return;
      if (openCs) openCs.close();
      build();
      (select.closest('dialog') || document.body).appendChild(list);
      list.hidden = false;
      pos();
      fadeUpd();
      wrap.classList.add('cs-open');
      btn.setAttribute('aria-expanded', 'true');
      var cur = state.rows.findIndex(function (r) { return r.__opt.selected; });
      setActive(cur >= 0 ? cur : next(-1, 1));
      openCs = state;
    }
    function close(focus) {
      if (openCs !== state) return;
      list.hidden = true;
      if (list.parentNode) list.parentNode.removeChild(list);
      wrap.classList.remove('cs-open');
      btn.setAttribute('aria-expanded', 'false');
      btn.removeAttribute('aria-activedescendant');
      openCs = null;
      if (focus) btn.focus();
    }
    state.close = close;
    function next(from, dir) {
      var n = state.rows.length;
      for (var k = 1; k <= n; k++) {
        var i = from + dir * k;
        if (i < 0 || i >= n) { if (from === -1 || dir === 0) continue; return from; }
        if (!state.rows[i].classList.contains('cs-dis')) return i;
      }
      return from;
    }
    function choose(i) {
      var r = state.rows[i];
      if (!r || r.classList.contains('cs-dis')) return;
      var changed = r.__opt.index !== select.selectedIndex;
      select.selectedIndex = r.__opt.index;
      label();
      close(true);
      if (changed) {
        select.dispatchEvent(new Event('input', { bubbles: true }));
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
    function typeahead(ch) {
      var now = Date.now();
      state.typed = (now - state.typedAt > 600 ? '' : state.typed) + ch.toLowerCase();
      state.typedAt = now;
      var start = openCs === state ? state.active : select.selectedIndex;
      var rows = openCs === state ? state.rows : (build(), state.rows);
      for (var k = 1; k <= rows.length; k++) {
        var i = (start + (state.typed.length === 1 ? k : k - 1) + rows.length) % rows.length;
        if (!rows[i].classList.contains('cs-dis') && rows[i].textContent.toLowerCase().indexOf(state.typed) === 0) {
          if (openCs === state) setActive(i); else { select.selectedIndex = rows[i].__opt.index; label(); select.dispatchEvent(new Event('change', { bubbles: true })); }
          return;
        }
      }
    }

    btn.addEventListener('click', function () { openCs === state ? close(true) : open(); });
    btn.addEventListener('keydown', function (e) {
      var isOpen = openCs === state, k = e.key;
      if (k === 'ArrowDown' || k === 'ArrowUp') {
        e.preventDefault();
        if (!isOpen) { open(); return; }
        setActive(next(state.active, k === 'ArrowDown' ? 1 : -1));
      } else if (k === 'Home' || k === 'End') {
        if (isOpen) { e.preventDefault(); setActive(k === 'Home' ? next(-1, 1) : next(state.rows.length, -1)); }
      } else if (k === 'Enter' || k === ' ') {
        if (isOpen) { e.preventDefault(); choose(state.active); }
        else if (k === ' ' || k === 'Enter') { e.preventDefault(); open(); }
      } else if (k === 'Escape') {
        if (isOpen) { e.preventDefault(); e.stopPropagation(); close(true); }
      } else if (k === 'Tab') {
        if (isOpen) close(false);
      } else if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        typeahead(k);
      }
    });
    list.addEventListener('mousemove', function (e) {
      var li = e.target.closest('.cs-opt');
      if (li && !li.classList.contains('cs-dis')) setActive(state.rows.indexOf(li), false);
    });
    list.addEventListener('mousedown', function (e) { e.preventDefault(); }); // fokus ostaje na dugmetu
    list.addEventListener('click', function (e) {
      var li = e.target.closest('.cs-opt');
      if (li) choose(state.rows.indexOf(li));
    });
    select.addEventListener('change', label);
    select.addEventListener('invalid', function () { btn.focus(); wrap.classList.add('cs-invalid'); });
    select.addEventListener('input', function () { wrap.classList.remove('cs-invalid'); });
    if (select.form) select.form.addEventListener('reset', function () { setTimeout(label, 0); });
    state.label = label;
    label();
  }

  function scan(root) {
    (root || document).querySelectorAll('select').forEach(enhance);
  }
  // Ručna sinhronizacija posle programske promene vrednosti (select.selectedIndex = ...)
  window.csSync = function (root) {
    (root || document).querySelectorAll('select').forEach(function (s) { if (s.__cs) s.__cs.label(); });
  };

  document.addEventListener('mousedown', function (e) {
    if (openCs && !openCs.wrap.contains(e.target) && !openCs.list.contains(e.target)) openCs.close(false);
  });
  window.addEventListener('resize', function () { if (openCs) openCs.close(false); });
  window.addEventListener('scroll', function (e) {
    if (openCs && !(e.target && openCs.list.contains && openCs.list.contains(e.target))) openCs.close(false);
  }, true);

  function start() {
    scan();
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType !== 1) return;
          if (n.tagName === 'SELECT') enhance(n); else if (n.querySelectorAll) scan(n);
        });
      });
    }).observe(document.documentElement, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

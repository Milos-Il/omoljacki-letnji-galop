/* Trka: fotografija na vrhu stranice svake trke (postavi, zameni, ukloni). Čuva se odmah. */
(function () {
  if (window.__trkaImg) return;
  window.__trkaImg = true;
  async function send(box, fd) {
    var r = await fetch('/api/admin/slika', { method: 'POST', body: fd });
    if (!r.ok) throw new Error('x');
    return r;
  }
  function show(box, url, on) {
    box.querySelector('.img-prev').style.backgroundImage = 'url("' + url + '")';
    box.classList.toggle('changed', on);
    box.querySelector('.rimg-go').lastChild.textContent = on ? 'Zameni sliku' : 'Postavi sliku';
  }
  document.addEventListener('click', async function (e) {
    var b = e.target.closest && e.target.closest('.rimg-go, .rimg-del'); if (!b) return;
    var box = b.closest('.rimg'), key = box.getAttribute('data-key');
    if (b.matches('.rimg-go')) return box.querySelector('.rimg-file').click();
    if (!(await window.adminConfirm('Ukloniti fotografiju ove trke? Na stranici će biti zajednička pozadina.', { ok: 'Ukloni', danger: true }))) return;
    var fd = new FormData(); fd.append('action', 'reset'); fd.append('key', key);
    try { var r = await send(box, fd); if (r.url.indexOf('msg=saved') === -1) throw new Error('x'); show(box, '/img/pejzaz-zalazak.svg', false); window.adminToast('Fotografija je uklonjena.', 'ok'); }
    catch (x) { window.adminToast('Nije uspelo. Proveri vezu i pokušaj ponovo.', 'err'); }
  });
  document.addEventListener('change', async function (e) {
    var el = e.target; if (!el.matches || !el.matches('.rimg-file') || !el.files[0]) return;
    var box = el.closest('.rimg'), key = box.getAttribute('data-key'), go = box.querySelector('.rimg-go'), st = box.querySelector('.rimg-st');
    go.classList.add('busy'); go.disabled = true; st.textContent = 'Otpremam…';
    try {
      var fd = new FormData(); fd.append('action', 'upload'); fd.append('key', key); fd.append('file', await window.adminImage(el.files[0]), 'i'); fd.append('small', await window.adminSmall(el.files[0]), 's');
      if (!(await (await send(box, fd)).json()).ok) throw new Error('x');
      show(box, '/slika/' + key + '?v=' + Date.now(), true); st.textContent = 'Sačuvano, slika je na sajtu.'; window.adminToast('Slika je sačuvana.', 'ok');
    } catch (x) { st.textContent = 'Nije uspelo. Probaj drugu sliku (JPEG, PNG ili WebP).'; window.adminToast('Slika nije sačuvana.', 'err'); }
    go.classList.remove('busy'); go.disabled = false; el.value = '';
  });
})();

/* Birač ikonica u editoru sadržaja. Prvo nudi izabrane ikonice sa srpskim rečima, a pretraga ide i kroz sve Tabler ikonice (engleski nazivi). */
(function () {
  var dlg = document.getElementById('m-ikona'), form = document.getElementById('content-form');
  if (!dlg || !form) return;
  var q = dlg.querySelector('#ik-q'), grid = dlg.querySelector('.ik-grid'), info = dlg.querySelector('.ik-info'), all = null, target = null;
  var TOP = 'run trcanje trkac;trophy pehar pobednik nagrada;medal medalja;medal-2 medalja zvezda;award priznanje nagrada;podium postolje mesta;crown kruna prvak;star zvezda;shirt majica;shirt-sport majica dres;number startni broj;id-badge-2 startni broj akreditacija;shoe patike cipele;shopping-bag kesa torba;backpack ranac torba;gift poklon paket;package paket kutija;bottle flasica voda napitak;droplet voda kap osvezenje;glass-full napitak sok;cup casa kafa;apple jabuka voce;lemon limun voce;meat hrana rostilj;tools-kitchen-2 hrana rucak;ice-cream sladoled;bolt energija munja plocica;battery-charging energija;map-2 mapa staza;map-pin lokacija mesto;route trasa staza;road put asfalt;mountain brdo uspon;trending-up uspon rast;flag zastava start;flag-2 cilj zastava;flag-3 start cilj;clock sat vreme;clock-bolt merenje cip vreme;stopwatch stoperica vreme merenje;alarm budilnik vreme;calendar datum kalendar;calendar-event datum dogadjaj;hourglass limit vreme;cpu cip merenje;first-aid-kit prva pomoc medicina;ambulance hitna pomoc;heartbeat zdravlje srce puls;heart srce ljubav;heart-handshake partner saradnja;shield-check bezbednost sigurnost;users-group zajednica ljudi grupa;users ljudi;user osoba;friends prijatelji druzenje;mood-kid deca dete;baby-carriage beba porodica;mood-smile osmeh zabava;old starost najstariji;man muskarac;woman zena;trees priroda drvece;tree drvo;leaf list priroda;plant biljka;flower cvet;sun sunce leto;sunset zalazak sunce;cloud oblak vreme;umbrella kisa kisobran;horse konj galop;horseshoe potkovica;dog pas ljubimac;bike bicikl;car auto parking;parking parking;bus autobus prevoz;tent sator kamp;bath tus kupatilo;toilet-paper toalet wc;music muzika;microphone voditelj mikrofon;confetti slavlje zabava;camera fotografija slike;photo slika fotografija;video snimak video;world internet sajt;device-laptop laptop sajt;speakerphone reklama promocija;ad baner reklama;building-store stand prodavnica;brand-instagram instagram mreze;brand-facebook facebook mreze;brand-tiktok tiktok;brand-youtube youtube;share podeli mreze;mail mejl posta;phone telefon;message poruka;message-circle poruka razgovor;help-circle pitanje pomoc;info-circle informacija;check potvrda ukljuceno;circle-check potvrda;checklist spisak lista;clipboard-list prijava spisak;file-text dokument pravila;coins novac kotizacija;coin novac dinar;cash novac uplata;qrcode qr kod placanje;copy kopiraj;receipt racun uplatnica;building-bank banka uplata;download preuzmi;credit-card kartica placanje;discount popust vaucer;ticket karta vaucer;ruler-measure duzina distanca;target meta cilj;rocket brzina raketa;flame vatra kalorije;barbell trening teretana;stretching zagrevanje istezanje;yoga istezanje zagrevanje;swimming plivanje;hand-stop stop volonter;thumb-up preporuka;sparkles sjaj novo;home kuca pocetna;building-church crkva selo;tractor traktor selo;wheat zito polje;lock zakljucano;lock-open otvoreno'
    .split(';').map(function (x) { var p = x.split(' '); return { n: p[0], w: ' ' + x.replace(/-/g, ' ') }; });
  var plain = function (s) { return s.toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(); };

  /* Nazivi svih ikonica čitaju se iz istog CSS-a koji ih i crta, pa se ne može izabrati ona koja ne postoji. */
  async function load() {
    if (all) return;
    all = [];
    try {
      var css = await (await fetch(document.querySelector('link[href*="tabler-icons"]').href)).text(), m, re = /\.ti-([a-z0-9-]+):{1,2}before/g, seen = {};
      while ((m = re.exec(css))) if (!seen[m[1]]) { seen[m[1]] = 1; all.push(m[1]); }
      if (all.length) TOP = TOP.filter(function (t) { return seen[t.n]; });
    } catch (x) { /* ostaju samo izabrane */ }
    if (dlg.open) draw();
  }
  function draw() {
    var s = plain(q.value), cur = target ? target.value : '', out = TOP.filter(function (t) { return !s || t.w.indexOf(' ' + s) > -1; }).map(function (t) { return t.n; });
    if (s) (all || []).forEach(function (n) { if (out.length < 160 && n.indexOf(s.replace(/ /g, '-')) > -1 && out.indexOf(n) < 0) out.push(n); });
    grid.textContent = '';
    out.forEach(function (n) {
      var b = document.createElement('button'), i = document.createElement('i');
      b.type = 'button'; b.title = n; b.setAttribute('aria-label', n); b.setAttribute('data-n', n); b.setAttribute('aria-pressed', String(n === cur));
      i.className = 'ti ti-' + n; i.setAttribute('aria-hidden', 'true'); b.appendChild(i); grid.appendChild(b);
    });
    info.textContent = out.length ? (s ? 'Pronađeno: ' + out.length + (out.length >= 160 ? ' (suzi pretragu)' : '') : 'Najčešće ikonice. Kucaj za pretragu svih.') : 'Nema rezultata. Probaj drugu reč ili naziv na engleskom.';
  }
  function choose(n) {
    var b = target.parentNode.querySelector('.ic-go');
    target.value = n; b.querySelector('i').className = 'ti ti-' + (n || 'icons'); b.querySelector('span').textContent = n ? 'Promeni ikonicu' : 'Izaberi ikonicu';
    target.dispatchEvent(new Event('input', { bubbles: true }));
    dlg.close(); b.focus();
  }
  form.addEventListener('click', function (e) {
    var b = e.target.closest('.ic-go'); if (!b) return;
    target = b.parentNode.querySelector('[data-icon]'); q.value = ''; load(); draw(); dlg.showModal(); q.focus();
    var on = grid.querySelector('[aria-pressed="true"]'); grid.scrollTop = on ? on.offsetTop - 80 : 0;
  });
  q.addEventListener('input', draw);
  q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var f = grid.querySelector('button'); if (f && q.value.trim()) choose(f.getAttribute('data-n')); } });
  grid.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) choose(b.getAttribute('data-n')); });
  dlg.querySelector('.ik-none').addEventListener('click', function () { choose(''); });
})();

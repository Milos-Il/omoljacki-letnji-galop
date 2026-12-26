import { nav, footerLinks, sponsors, pack, included, stats, timeline, values, team } from './site';
import { awardsList, faq } from './content';

// Polja koja se mogu menjati iz dashboarda (Sadržaj). Podrazumevani tekst/slika važe dok se polje ne izmeni.
export type Field = {
  page: string;
  key: string; // samo slova, brojevi i _
  label: string;
  type: 'text' | 'textarea' | 'image' | 'list' | 'toggle'; // toggle: '1' uključeno, '0' isključeno
  def: string;
  hint?: string;
  blank?: boolean; // prazno polje znači „ne prikazuj“ (inače se vraća početni tekst)
  png?: boolean; // logo: čuva se kao PNG sa providnom pozadinom
  // Samo za type 'list': kolone jedne stavke i početne stavke. Prva kolona je obavezna.
  items?: ListCol[];
  defList?: Record<string, string>[];
  addLabel?: string;
};
export type ListCol = { k: string; label: string; type: 'text' | 'textarea' | 'icon' | 'image' | 'link'; req?: boolean }; // link: proverena adresa (safeHref)

const linkCols: ListCol[] = [{ k: 'label', label: 'Naziv', type: 'text' }, { k: 'href', label: 'Adresa', type: 'link', req: true }];
const icon: ListCol = { k: 'icon', label: 'Ikonica', type: 'icon' };
const list = (page: string, key: string, label: string, items: ListCol[], defList: Record<string, string>[], addLabel = 'Dodaj stavku', hint?: string): Field =>
  ({ page, key, label, type: 'list', def: '', items, defList, addLabel, hint });
const rows = <T extends Record<string, any>>(a: T[], pick: (x: T) => Record<string, string>) => a.map(pick);

export const PAGES: Record<string, string> = {
  pocetna: 'Početna',
  'o-nama': 'O nama',
  trke: 'Trke',
  nagrade: 'Nagrade',
  rezultati: 'Rezultati',
  galerija: 'Galerija (naslovi)',
  kontakt: 'Kontakt',
  prijava: 'Prijava i uplata',
  partneri: 'Postani partner',
  pravila: 'Pravila trke',
  privatnost: 'Politika privatnosti',
  opste: 'Opšte (logo, meni, futer)',
};

export const FIELDS: Field[] = [
  // ---- Početna
  { page: 'pocetna', key: 'home_hero_title', label: 'Glavni naslov (novi red = prelom reda)', type: 'textarea', def: 'Omoljački\nletnji galop' },
  { page: 'pocetna', key: 'home_hero_img', label: 'Pozadina na vrhu stranice', type: 'image', def: '/img/pejzaz-pocetna.svg', hint: 'Široka fotografija, najbolje horizontalna.' },
  { page: 'pocetna', key: 'home_hero_lead', label: 'Kratak tekst ispod naslova', type: 'textarea', def: 'Jedno leto, jedno selo, jedna staza. Dođi da trčiš, da se družiš i da osetiš kako se u Omoljici galopira.' },
  { page: 'pocetna', key: 'home_hero_right', label: 'Tekst na desnoj strani fotografije', type: 'toggle', def: '1', hint: 'Isključi ako su ljudi na tvojoj fotografiji desno. Na telefonu je raspored uvek isti.' },
  { page: 'pocetna', key: 'home_about_img', label: 'Fotografija pored uvodnog teksta', type: 'image', def: '/img/pejzaz-dan.svg' },
  { page: 'pocetna', key: 'home_about_alt', label: 'Opis fotografije (za čitače ekrana)', type: 'text', def: 'Trkači na stazi', blank: true },
  { page: 'pocetna', key: 'home_about_eyebrow', label: 'Mala oznaka iznad naslova', type: 'text', def: 'O Omoljačkom letnjem galopu' },
  { page: 'pocetna', key: 'home_about_title', label: 'Naslov uvodnog dela', type: 'text', def: 'Omoljački letnji galop je više od trke, to je slavlje.' },
  { page: 'pocetna', key: 'home_about_strong', label: 'Uvodni pasus (istaknut)', type: 'textarea', def: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore.' },
  { page: 'pocetna', key: 'home_about_body', label: 'Uvodni pasus (običan)', type: 'textarea', def: 'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore.' },
  { page: 'pocetna', key: 'home_about_btn', label: 'Tekst veze ka stranici O nama', type: 'text', def: 'Saznaj više' },
  { page: 'pocetna', key: 'home_runners_show', label: 'Prikaži broj prijavljenih', type: 'toggle', def: '1', hint: 'Broj se uzima iz prijava i prikazuje tek kad ima bar jedne.' },
  { page: 'pocetna', key: 'home_runners_label', label: 'Natpis uz broj prijavljenih', type: 'text', def: 'Prijavljeni trkači' },
  { page: 'pocetna', key: 'home_count_show', label: 'Prikaži odbrojavanje', type: 'toggle', def: '1', hint: 'Datum i vreme starta se unose u „Trka“ → „Osnovni podaci“, po srpskom vremenu.' },
  { page: 'pocetna', key: 'home_count_title', label: 'Naslov dok odbrojavanje traje', type: 'text', def: 'Do starta je ostalo' },
  { page: 'pocetna', key: 'home_count_wait', label: 'Poruka dok datum nije unet', type: 'text', def: 'Datum trke objavljujemo uskoro' },
  { page: 'pocetna', key: 'home_count_done', label: 'Poruka posle starta', type: 'text', def: 'Trka je startovala. Hvala svima koji trče sa nama!' },
  { page: 'pocetna', key: 'home_races_eyebrow', label: 'Mala oznaka iznad naslova', type: 'text', def: 'Kategorije trka' },
  { page: 'pocetna', key: 'home_races_title', label: 'Naslov', type: 'text', def: 'Izaberi trku. Trči svojim tempom.' },
  { page: 'pocetna', key: 'home_races_empty', label: 'Poruka kad nema prikazanih trka', type: 'text', def: 'Trke za ovo izdanje objavljujemo uskoro.' },
  { page: 'pocetna', key: 'home_strip_img', label: 'Pozadina trake „Jesi li spreman?“ (koristi se i na stranicama O nama i Nagrade)', type: 'image', def: '/img/petrol.svg', hint: 'Dok ne postaviš fotografiju, traka je zlatna, bez slike.' },
  { page: 'pocetna', key: 'home_strip_title', label: 'Naslov trake', type: 'text', def: 'Medalje, pehari i još više. Jesi li spreman?' },
  { page: 'pocetna', key: 'home_awards_show', label: 'Prikaži odeljak', type: 'toggle', def: '1' },
  { page: 'pocetna', key: 'home_awards_eyebrow', label: 'Mala oznaka iznad naslova', type: 'text', def: 'Zasluži nagradu!' },
  { page: 'pocetna', key: 'home_awards_img', label: 'Fotografija uz nagrade', type: 'image', def: '/img/medalja.svg' },
  { page: 'pocetna', key: 'home_awards_alt', label: 'Opis fotografije (za čitače ekrana)', type: 'text', def: 'Medalja u obliku potkovice', blank: true },
  { page: 'pocetna', key: 'home_awards_title', label: 'Naslov odeljka o nagradama', type: 'text', def: 'Vrhunski izazov, vrhunska nagrada!' },
  { page: 'pocetna', key: 'home_awards_text', label: 'Tekst odeljka o nagradama', type: 'textarea', def: 'Osvoji stazu i nagrade koje slave tvoj trud i brzinu.' },
  list('pocetna', 'home_awards_list', 'Istaknute nagrade', [{ k: 'title', label: 'Naziv', type: 'text' }, icon], [
    { title: 'Prva tri mesta', icon: 'trophy' },
    { title: 'Medalja za sve koji završe', icon: 'medal' },
    { title: 'Nagrade po kategorijama', icon: 'gift' },
  ], 'Dodaj nagradu', 'Najlepše izgleda sa tri stavke.'),
  { page: 'pocetna', key: 'home_awards_btn', label: 'Tekst veze ka stranici Nagrade', type: 'text', def: 'Sve nagrade' },

  // ---- O nama
  { page: 'o-nama', key: 'about_hero_img', label: 'Pozadina na vrhu stranice', type: 'image', def: '/img/pejzaz-zalazak.svg' },
  { page: 'o-nama', key: 'about_hero_title', label: 'Naslov (novi red = prelom reda)', type: 'textarea', def: 'Priča o\nOmoljačkom letnjem galopu' },
  { page: 'o-nama', key: 'about_hero_text', label: 'Kratak tekst ispod naslova', type: 'textarea', def: 'Trka koja je počela kao poziv komšijama da zajedno istrče kroz selo, a izrasla u praznik trčanja u Omoljici.' },
  { page: 'o-nama', key: 'about_who_eyebrow', label: 'Mala oznaka iznad naslova', type: 'text', def: 'Ko smo mi' },
  { page: 'o-nama', key: 'about_who_title', label: 'Naslov', type: 'text', def: 'Trka koju su napravili ljudi iz Omoljice.' },
  { page: 'o-nama', key: 'about_who_p1', label: 'Prvi pasus', type: 'textarea', def: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.' },
  { page: 'o-nama', key: 'about_who_p2', label: 'Drugi pasus', type: 'textarea', def: 'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.' },
  { page: 'o-nama', key: 'about_who_p3', label: 'Treći pasus', type: 'textarea', def: 'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.' },
  { page: 'o-nama', key: 'about_photo_img', label: 'Velika fotografija pored teksta', type: 'image', def: '/img/pejzaz-dan.svg', hint: 'Najbolje horizontalna, odnos oko 5:3.' },
  { page: 'o-nama', key: 'about_photo_alt', label: 'Opis fotografije (za čitače ekrana)', type: 'text', def: 'Trkači na stazi', blank: true },
  { page: 'o-nama', key: 'about_stats_show', label: 'Prikaži brojke', type: 'toggle', def: '1' },
  { page: 'o-nama', key: 'about_history_show', label: 'Prikaži istoriju', type: 'toggle', def: '1' },
  { page: 'o-nama', key: 'about_history_eyebrow', label: 'Mala oznaka iznad istorije', type: 'text', def: 'Istorija' },
  { page: 'o-nama', key: 'about_history_title', label: 'Naslov istorije', type: 'text', def: 'Od prvog starta do četvrtog izdanja.' },
  { page: 'o-nama', key: 'about_strip_title', label: 'Naslov trake pri dnu', type: 'text', def: 'Budi deo četvrtog galopa.' },
  // ---- Početna: liste
  { page: 'pocetna', key: 'home_sponsors_show', label: 'Prikaži odeljak', type: 'toggle', def: '1' },
  { page: 'pocetna', key: 'home_sponsors_eyebrow', label: 'Mala oznaka', type: 'text', def: 'Sponzori i partneri' },
  { page: 'pocetna', key: 'home_sponsors_title', label: 'Naslov', type: 'text', def: 'Zajedno gradimo.' },
  list('pocetna', 'home_sponsors', 'Sponzori i partneri', [{ k: 'name', label: 'Naziv', type: 'text' }, { k: 'logo', label: 'Logo (nije obavezan)', type: 'image' }, { k: 'url', label: 'Adresa sajta (nije obavezna)', type: 'link' }], sponsors.map((n) => ({ name: n, logo: '', url: '' })), 'Dodaj sponzora', 'Ako sponzor ima logo, prikazuje se umesto naziva. Najbolje providan PNG ili JPEG na beloj pozadini.'),
  { page: 'pocetna', key: 'home_sponsors_btn', label: 'Tekst veze ka stranici Postani partner', type: 'text', def: 'Postani partner' },
  { page: 'pocetna', key: 'home_pack_show', label: 'Prikaži odeljak', type: 'toggle', def: '1' },
  { page: 'pocetna', key: 'home_pack_img', label: 'Fotografija startnog paketa', type: 'image', def: '/img/startni-paket.svg', hint: 'Prikazuje se na tabletu i računaru. Na telefonu ostaje samo spisak.' },
  { page: 'pocetna', key: 'home_pack_alt', label: 'Opis fotografije (za čitače ekrana)', type: 'text', def: 'Startni paket: majica, medalja i kesa', blank: true },
  { page: 'pocetna', key: 'home_pack_eyebrow', label: 'Mala oznaka iznad naslova', type: 'text', def: 'Startni paket' },
  { page: 'pocetna', key: 'home_pack_title', label: 'Naslov startnog paketa', type: 'text', def: 'Trči za zdravlje, trči za život!' },
  list('pocetna', 'home_pack', 'Startni paket', [{ k: 'title', label: 'Naziv', type: 'text' }, { k: 'text', label: 'Opis', type: 'textarea' }, icon], rows(pack, (x) => ({ ...x })), 'Dodaj stavku paketa'),

  // ---- O nama: liste
  list('o-nama', 'about_stats', 'Brojke', [{ k: 'big', label: 'Broj / godina', type: 'text' }, { k: 'label', label: 'Opis', type: 'text' }, icon], rows(stats, (x) => ({ ...x })), 'Dodaj brojku', 'Upiši samo tačne podatke.'),
  list('o-nama', 'about_timeline', 'Istorija', [{ k: 'year', label: 'Godina i naziv', type: 'text' }, { k: 'text', label: 'Opis', type: 'textarea' }], rows(timeline, (x) => ({ year: x.year, text: x.text })), 'Dodaj godinu'),
  { page: 'o-nama', key: 'about_values_show', label: 'Prikaži vrednosti', type: 'toggle', def: '1' },
  { page: 'o-nama', key: 'about_values_img', label: 'Fotografija uz vrednosti', type: 'image', def: '/img/pejzaz-zalazak.svg', hint: 'Prikazuje se na tabletu i računaru.' },
  { page: 'o-nama', key: 'about_values_alt', label: 'Opis fotografije (za čitače ekrana)', type: 'text', def: 'Zalazak sunca iznad polja kod Omoljice', blank: true },
  { page: 'o-nama', key: 'about_values_eyebrow', label: 'Oznaka iznad vrednosti', type: 'text', def: 'Zašto trčimo' },
  { page: 'o-nama', key: 'about_values_title', label: 'Naslov vrednosti', type: 'text', def: 'Tri stvari koje nas vode.' },
  list('o-nama', 'about_values', 'Vrednosti', [{ k: 'title', label: 'Naslov', type: 'text' }, { k: 'text', label: 'Opis', type: 'textarea' }, icon], rows(values, (x) => ({ ...x })), 'Dodaj vrednost'),
  { page: 'o-nama', key: 'about_team_show', label: 'Prikaži tim', type: 'toggle', def: '1' },
  { page: 'o-nama', key: 'about_team_eyebrow', label: 'Oznaka iznad tima', type: 'text', def: 'Organizacija' },
  { page: 'o-nama', key: 'about_team_title', label: 'Naslov tima', type: 'text', def: 'Ljudi iza trke.' },
  list('o-nama', 'about_team', 'Tim', [{ k: 'name', label: 'Ime i prezime', type: 'text' }, { k: 'role', label: 'Uloga', type: 'text' }, { k: 'photo', label: 'Fotografija (nije obavezna, najbolje kvadratna)', type: 'image' }], rows(team, (x) => ({ name: x.name, role: x.role, photo: '' })), 'Dodaj člana', 'Bez fotografije se prikazuju inicijali. Početna imena su izmišljena.'),

  // ---- Trke
  { page: 'trke', key: 'races_hero_img', label: 'Pozadina na vrhu stranice', type: 'image', def: '/img/pejzaz-zalazak.svg' },
  { page: 'trke', key: 'races_hero_crumb', label: 'Mala oznaka (putanja)', type: 'text', def: 'Kategorije trka' },
  { page: 'trke', key: 'races_hero_title', label: 'Naslov (novi red = prelom reda)', type: 'textarea', def: 'Izaberi trku.\nTrči svojim tempom.' },
  { page: 'trke', key: 'races_hero_text', label: 'Kratak tekst ispod naslova', type: 'textarea', def: 'Svaka distanca je merena čipom, podržana tačkama osveženja i medicinskom pomoći.' },
  { page: 'trke', key: 'races_list_eyebrow', label: 'Mala oznaka iznad spiska trka', type: 'text', def: 'Trke' },
  { page: 'trke', key: 'races_list_title', label: 'Naslov iznad spiska trka', type: 'text', def: 'Sve trke ovog izdanja' },
  { page: 'trke', key: 'races_list_btn', label: 'Tekst veze ka stranici trke', type: 'text', def: 'Detalji trke' },
  { page: 'trke', key: 'races_incl_eyebrow', label: 'Oznaka iznad „Šta je uključeno“', type: 'text', def: 'Uz svaku trku' },
  { page: 'trke', key: 'races_incl_title', label: 'Naslov „Šta je uključeno“', type: 'text', def: 'Šta je uključeno' },
  list('trke', 'races_included', 'Šta je uključeno', [{ k: 'title', label: 'Naziv', type: 'text' }, { k: 'text', label: 'Opis', type: 'text' }, icon], rows(included, (x) => ({ ...x })), 'Dodaj stavku'),
  { page: 'trke', key: 'schedule_eyebrow', label: 'Raspored: oznaka iznad naslova', type: 'text', def: 'Dan trke' },
  { page: 'trke', key: 'schedule_title', label: 'Raspored: naslov', type: 'text', def: 'Kako izgleda dan trke.' },
  { page: 'trke', key: 'schedule_text', label: 'Raspored: uvodni tekst', type: 'textarea', def: 'Satnica po fazama dana. Dođi na vreme da preuzmeš startni paket i zagreješ se.' },
  list('trke', 'schedule_list', 'Raspored dana trke', [{ k: 'time', label: 'Vreme', type: 'text' }, { k: 'title', label: 'Šta se dešava', type: 'text' }, { k: 'text', label: 'Detalj (nije obavezan)', type: 'textarea' }], [
    { time: '08:00', title: 'Preuzimanje startnih paketa', text: '' },
    { time: '09:00', title: 'Zagrevanje', text: '' },
    { time: '09:30', title: 'Start trke na 21 km', text: '' },
    { time: '09:45', title: 'Start trke na 10 km', text: '' },
    { time: '10:00', title: 'Start trke na 5 km', text: '' },
    { time: '11:00', title: 'Dečija trka', text: '' },
    { time: '12:30', title: 'Dodela nagrada', text: '' },
  ], 'Dodaj stavku', 'Redosled menjaš strelicama. Početni raspored je okviran, prilagodi ga svojoj trci.'),
  { page: 'trke', key: 'schedule_note', label: 'Raspored: napomena (prazno = bez napomene)', type: 'text', blank: true, def: 'Satnica je okvirna i biće potvrđena pre trke.' },
  { page: 'trke', key: 'races_cta_title', label: 'Naslov poziva na kontakt', type: 'text', def: 'Nisi siguran koju distancu da izabereš?' },
  { page: 'trke', key: 'races_cta_text', label: 'Tekst poziva na kontakt', type: 'text', def: 'Javi nam se i pomoći ćemo ti da izabereš trku po meri.' },
  { page: 'trke', key: 'races_cta_btn', label: 'Dugme', type: 'text', def: 'Kontaktirajte nas' },
  { page: 'trke', key: 'races_cta_img', label: 'Fotografija pored poziva', type: 'image', def: '/img/pejzaz-dan.svg' },
  { page: 'trke', key: 'races_cta_alt', label: 'Opis fotografije (za čitače ekrana)', type: 'text', def: 'Staza kroz polja oko Omoljice', blank: true },
  // Zajednički tekstovi za stranicu svake trke (/trke/…). {trka} = naziv trke.
  { page: 'trke', key: 'rp_hero_img', label: 'Pozadina za trke koje nemaju svoju fotografiju', type: 'image', def: '/img/pejzaz-zalazak.svg', hint: 'Fotografija za pojedinačnu trku postavlja se u „Trka“ → „Opisi i fotografije trka“.' },
  { page: 'trke', key: 'rp_facts_eyebrow', label: 'Podaci: mala oznaka', type: 'text', def: 'Detalji trke' },
  { page: 'trke', key: 'rp_facts_title', label: 'Podaci: naslov', type: 'text', def: 'Sve što treba da znaš.' },
  { page: 'trke', key: 'rp_band_title', label: 'Poziv na prijavu: naslov', type: 'text', def: 'Prijavi se: {trka}', hint: '{trka} se zamenjuje nazivom trke, npr. Rekreativna trka 5 km.' },
  { page: 'trke', key: 'rp_band_text', label: 'Poziv na prijavu: tekst', type: 'text', def: 'Izaberi svoj tempo i trči sa nama kroz Omoljicu.', blank: true },
  { page: 'trke', key: 'rp_route_eyebrow', label: 'Staza: mala oznaka', type: 'text', def: 'Staza' },
  { page: 'trke', key: 'rp_route_title', label: 'Staza: naslov', type: 'text', def: 'Ovako izgleda trasa' },
  { page: 'trke', key: 'rp_profile_title', label: 'Staza: naslov profila visine', type: 'text', def: 'Profil visine' },
  { page: 'trke', key: 'rp_route_empty_title', label: 'Staza još nije objavljena: naslov', type: 'text', def: 'Trasa stiže uskoro' },
  { page: 'trke', key: 'rp_route_empty', label: 'Staza još nije objavljena: tekst', type: 'textarea', def: 'Mapu, profil visine i GPX fajl objavljujemo čim trasa bude potvrđena.' },
  { page: 'trke', key: 'rp_route_img', label: 'Staza još nije objavljena: fotografija', type: 'image', def: '/img/pejzaz-dan.svg' },
  { page: 'trke', key: 'rp_incl_eyebrow', label: 'Šta je uključeno: mala oznaka', type: 'text', def: 'Uključeno u trku' },
  { page: 'trke', key: 'rp_incl_title', label: 'Šta je uključeno: naslov', type: 'text', def: 'Šta dobijaš' },
  { page: 'trke', key: 'rp_others_eyebrow', label: 'Ostale trke: mala oznaka', type: 'text', def: 'Ostale trke' },
  { page: 'trke', key: 'rp_others_title', label: 'Ostale trke: naslov', type: 'text', def: 'Možda te zanima i' },
  { page: 'trke', key: 'rp_cta_title', label: 'Zlatna traka: naslov', type: 'text', def: 'Prijavi se već danas!' },
  { page: 'trke', key: 'rp_hidden', label: 'Poruka na stranici sakrivene trke', type: 'text', def: 'Ova trka trenutno nije u ponudi.' },

  // ---- Nagrade
  { page: 'nagrade', key: 'awards_hero_img', label: 'Pozadina na vrhu stranice', type: 'image', def: '/img/pejzaz-zalazak.svg' },
  { page: 'nagrade', key: 'awards_hero_title', label: 'Naslov (novi red = prelom reda)', type: 'textarea', def: 'Vrhunski izazov,\nvrhunska nagrada!' },
  { page: 'nagrade', key: 'awards_hero_text', label: 'Kratak tekst ispod naslova', type: 'textarea', def: 'Osvoji stazu i nagrade koje slave tvoj trud i brzinu.' },
  { page: 'nagrade', key: 'awards_eyebrow', label: 'Mala oznaka iznad naslova', type: 'text', def: 'Šta se osvaja' },
  { page: 'nagrade', key: 'awards_title', label: 'Naslov', type: 'text', def: 'Nagrade za sve' },
  list('nagrade', 'awards_list', 'Nagrade', [{ k: 'title', label: 'Naziv', type: 'text' }, { k: 'text', label: 'Opis', type: 'textarea' }, icon], rows(awardsList, (x) => ({ ...x })), 'Dodaj nagradu'),
  { page: 'nagrade', key: 'awards_empty', label: 'Poruka kad nema nagrada na listi', type: 'text', def: 'Listu nagrada objavljujemo uskoro.' },
  { page: 'nagrade', key: 'awards_medal_show', label: 'Prikaži odeljak o medalji', type: 'toggle', def: '1' },
  { page: 'nagrade', key: 'awards_medal_title', label: 'Medalja: naslov', type: 'text', def: 'Medalja koja čuva uspomenu' },
  { page: 'nagrade', key: 'awards_medal_text', label: 'Medalja: tekst', type: 'textarea', def: 'Potkovica sa trkačem, znak Omoljačkog letnjeg galopa, za svakog ko stigne do cilja.', blank: true },
  { page: 'nagrade', key: 'awards_medal_img', label: 'Medalja: fotografija', type: 'image', def: '/img/medalja.svg' },
  { page: 'nagrade', key: 'awards_medal_alt', label: 'Medalja: opis fotografije (za čitače ekrana)', type: 'text', def: 'Medalja u obliku potkovice', blank: true },
  { page: 'nagrade', key: 'awards_note', label: 'Napomena ispod nagrada (prazno = bez napomene)', type: 'text', blank: true, def: 'Nagrade su primera radi. Konačna lista biće objavljena pre trke.' },

  // ---- Rezultati
  { page: 'rezultati', key: 'results_hero_img', label: 'Pozadina na vrhu stranice', type: 'image', def: '/img/petrol.svg' },
  { page: 'rezultati', key: 'results_hero_title', label: 'Naslov (novi red = prelom reda)', type: 'textarea', def: 'Rezultati' },
  { page: 'rezultati', key: 'results_hero_text', label: 'Kratak tekst ispod naslova', type: 'textarea', def: 'Rezultati se objavljuju posle trke, po distanci i kategoriji.' },
  { page: 'rezultati', key: 'results_eyebrow', label: 'Mala oznaka iznad naslova', type: 'text', def: 'Arhiva' },
  { page: 'rezultati', key: 'results_title', label: 'Naslov', type: 'text', def: 'Prošla izdanja' },
  list('rezultati', 'results_editions', 'Izdanja', [{ k: 'year', label: 'Godina', type: 'text' }, { k: 'label', label: 'Naziv (npr. 3. izdanje)', type: 'text' }, { k: 'link', label: 'Veza do rezultata (prazno = „Uskoro“)', type: 'link' }], [{ year: '2026', label: '3. izdanje', link: '' }, { year: '2025', label: '2. izdanje', link: '' }, { year: '2024', label: '1. izdanje', link: '' }], 'Dodaj izdanje'),
  { page: 'rezultati', key: 'results_note', label: 'Napomena ispod liste (prazno = bez napomene)', type: 'text', blank: true, def: 'Rezultati prošlih izdanja biće dodati kada ih unesemo u sistem.' },
  { page: 'rezultati', key: 'results_empty_title', label: 'Naslov dok nijedno izdanje nema rezultate', type: 'text', def: 'Rezultati još nisu objavljeni.' },
  { page: 'rezultati', key: 'results_btn', label: 'Dugme uz izdanje sa rezultatima', type: 'text', def: 'Rezultati' },
  { page: 'rezultati', key: 'results_soon', label: 'Oznaka uz izdanje bez rezultata', type: 'text', def: 'Uskoro' },

  // ---- Galerija (albumi i fotografije se vode u odeljku „Galerija“)
  { page: 'galerija', key: 'gallery_hero_img', label: 'Pozadina na vrhu stranice (i na stranici albuma)', type: 'image', def: '/img/pejzaz-zalazak.svg' },
  { page: 'galerija', key: 'gallery_hero_title', label: 'Naslov (novi red = prelom reda)', type: 'textarea', def: 'Galerija' },
  { page: 'galerija', key: 'gallery_hero_text', label: 'Kratak tekst ispod naslova', type: 'textarea', def: 'Fotografije sa prethodnih izdanja trke, po godinama.' },
  { page: 'galerija', key: 'gallery_title', label: 'Naslov iznad albuma', type: 'text', def: 'Albumi' },
  { page: 'galerija', key: 'gallery_all', label: 'Filter: sve godine', type: 'text', def: 'Sve godine', hint: 'Filter se pojavljuje kad postoje albumi iz bar dve godine.' },
  { page: 'galerija', key: 'gallery_back', label: 'Album: veza nazad', type: 'text', def: 'Svi albumi' },
  { page: 'galerija', key: 'gallery_download', label: 'Album: veza za preuzimanje', type: 'text', def: 'Preuzmi fotografiju' },
  { page: 'galerija', key: 'gallery_empty_title', label: 'Naslov dok nema albuma', type: 'text', def: 'Fotografije stižu uskoro' },
  { page: 'galerija', key: 'gallery_empty_text', label: 'Tekst dok nema albuma', type: 'text', def: 'Objavićemo ih posle trke.', blank: true },
  { page: 'galerija', key: 'gallery_album_empty', label: 'Poruka u praznom albumu', type: 'text', def: 'U ovom albumu još nema fotografija.' },

  // ---- Kontakt
  { page: 'kontakt', key: 'contact_hero_img', label: 'Pozadina na vrhu stranice', type: 'image', def: '/img/pejzaz-zalazak.svg' },
  { page: 'kontakt', key: 'contact_hero_title', label: 'Naslov (novi red = prelom reda)', type: 'textarea', def: 'Kontaktirajte nas' },
  { page: 'kontakt', key: 'contact_hero_text', label: 'Kratak tekst ispod naslova', type: 'textarea', def: 'Imaš pitanje o trci? Javi nam se, rado ćemo odgovoriti.' },
  { page: 'kontakt', key: 'contact_info_eyebrow', label: 'Kontakt podaci: mala oznaka', type: 'text', def: 'Kontakt', hint: 'E-pošta, telefon, Instagram i lokacija se menjaju u „Opšte“.' },
  { page: 'kontakt', key: 'contact_info_title', label: 'Kontakt podaci: naslov', type: 'text', def: 'Kako da nas kontaktiraš' },
  { page: 'kontakt', key: 'contact_form_eyebrow', label: 'Mala oznaka iznad obrasca', type: 'text', def: 'Pošalji poruku' },
  { page: 'kontakt', key: 'contact_form_title', label: 'Naslov iznad obrasca', type: 'text', def: 'Napiši nam.' },
  { page: 'kontakt', key: 'contact_l_name', label: 'Polje: ime', type: 'text', def: 'Ime' },
  { page: 'kontakt', key: 'contact_p_name', label: 'Nagoveštaj: ime', type: 'text', def: 'Unesi svoje ime' },
  { page: 'kontakt', key: 'contact_l_email', label: 'Polje: e-pošta', type: 'text', def: 'E-pošta' },
  { page: 'kontakt', key: 'contact_p_email', label: 'Nagoveštaj: e-pošta', type: 'text', def: 'Unesi svoju e-poštu' },
  { page: 'kontakt', key: 'contact_l_body', label: 'Polje: poruka', type: 'text', def: 'Poruka' },
  { page: 'kontakt', key: 'contact_p_body', label: 'Nagoveštaj: poruka', type: 'text', def: 'Napiši svoje pitanje ili poruku…' },
  { page: 'kontakt', key: 'contact_btn', label: 'Dugme za slanje', type: 'text', def: 'Pošalji poruku' },
  { page: 'kontakt', key: 'contact_sent', label: 'Poruka posle uspešnog slanja', type: 'text', def: 'Poruka je poslata. Javićemo ti se uskoro.' },
  { page: 'kontakt', key: 'contact_err', label: 'Poruka o grešci', type: 'text', def: 'Proveri da li su sva polja popunjena i da je e-pošta ispravna.' },
  { page: 'kontakt', key: 'contact_faq_eyebrow', label: 'Oznaka iznad čestih pitanja', type: 'text', def: 'Česta pitanja' },
  { page: 'kontakt', key: 'contact_faq_title', label: 'Naslov čestih pitanja', type: 'text', def: 'Možda je odgovor ovde.' },
  list('kontakt', 'contact_faq', 'Česta pitanja', [{ k: 'q', label: 'Pitanje', type: 'text' }, { k: 'a', label: 'Odgovor', type: 'textarea' }], rows(faq, (x) => ({ ...x })), 'Dodaj pitanje', 'E-pošta, telefon i mreže se menjaju u „Opšte“.'),
  { page: 'kontakt', key: 'contact_partner_show', label: 'Prikaži poziv partnerima', type: 'toggle', def: '1' },
  { page: 'kontakt', key: 'contact_partner_eyebrow', label: 'Poziv partnerima: mala oznaka', type: 'text', def: 'Saradnja' },
  { page: 'kontakt', key: 'contact_partner_title', label: 'Poziv partnerima: naslov', type: 'text', def: 'Postani partner' },
  { page: 'kontakt', key: 'contact_partner_text', label: 'Poziv partnerima: tekst', type: 'text', def: 'Želiš da podržiš Omoljački letnji galop? Pogledaj šta partneri dobijaju i javi nam se.', blank: true },
  { page: 'kontakt', key: 'contact_partner_btn', label: 'Poziv partnerima: dugme', type: 'text', def: 'Saznaj više' },

  // ---- Prijava
  { page: 'prijava', key: 'signup_hero_img', label: 'Pozadina na vrhu stranice', type: 'image', def: '/img/petrol.svg' },
  { page: 'prijava', key: 'signup_hero_title', label: 'Naslov (novi red = prelom reda)', type: 'textarea', def: 'Prijavi se\nza trku' },
  { page: 'prijava', key: 'signup_hero_text', label: 'Kratak tekst ispod naslova', type: 'textarea', def: 'Popuni podatke za prijavu. Traje manje od minuta.' },
  { page: 'prijava', key: 'signup_race_eyebrow', label: 'Izbor trke: mala oznaka', type: 'text', def: 'Izaberi trku' },
  { page: 'prijava', key: 'signup_race_title', label: 'Izbor trke: naslov', type: 'text', def: 'Na kojoj trci želiš da učestvuješ?' },
  { page: 'prijava', key: 'signup_data_eyebrow', label: 'Naslov iznad ličnih podataka', type: 'text', def: 'Tvoji podaci' },
  { page: 'prijava', key: 'signup_btn', label: 'Dugme za slanje', type: 'text', def: 'Pošalji prijavu' },
  { page: 'prijava', key: 'signup_closed', label: 'Poruka dok su prijave zatvorene (prvi red je istaknut)', type: 'textarea', def: 'Prijave još nisu otvorene.\nDatum otvaranja prijava objavićemo uskoro.' },
  { page: 'prijava', key: 'signup_sum_title', label: 'Pregled prijave: naslov', type: 'text', def: 'Tvoja prijava' },
  { page: 'prijava', key: 'signup_sum_empty', label: 'Pregled prijave: dok trka nije izabrana', type: 'text', def: 'Izaberi trku' },
  { page: 'prijava', key: 'signup_incl_title', label: 'Pregled prijave: naslov iznad paketa', type: 'text', def: 'U startnini je uključeno:', hint: 'Spisak ispod je startni paket sa Početne.' },
  { page: 'prijava', key: 'signup_sum_note', label: 'Pregled prijave: napomena', type: 'text', def: 'Posle prijave dobijaš uputstvo za uplatu.', blank: true },

  list('prijava', 'signup_shirts', 'Veličine majica', [{ k: 'size', label: 'Veličina', type: 'text' }], ['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((size) => ({ size })), 'Dodaj veličinu', 'Ponuđene veličine na prijavi, ovim redom. Možeš da dodaš i dečije (npr. „Dečija 128“). Ako obrišeš sve, polje se ne prikazuje na prijavi.'),
  { page: 'prijava', key: 'signup_consent', label: 'Tekst saglasnosti uz obrazac (iza njega stoji veza do Politike privatnosti)', type: 'textarea', def: 'Saglasan/saglasna sam sa pravilima trke i obradom mojih ličnih podataka radi organizacije trke. Za maloletne učesnike potvrđujem da sam roditelj ili staratelj i da dajem saglasnost za učešće.' },
  { page: 'prijava', key: 'signup_ok_title', label: 'Poruka posle prijave', type: 'text', def: 'Prijava je primljena.' },
  { page: 'prijava', key: 'signup_ok_text', label: 'Objašnjenje statusa posle prijave', type: 'textarea', def: 'Tvoj status je „Prijavljen“. Kada potvrdimo uplatu kotizacije, status postaje „Spreman“. Javićemo se na broj telefona koji si ostavio.' },
  { page: 'prijava', key: 'signup_bib_title', label: 'Startni broj: natpis', type: 'text', def: 'Tvoj startni broj', hint: 'Broj se prikazuje samo trkaču, odmah posle prijave, ako trka ima unet početni broj.' },
  { page: 'prijava', key: 'signup_bib_text', label: 'Startni broj: objašnjenje', type: 'textarea', def: 'Zapamti ga. Sam broj dobijaš uz startni paket, a ako se nešto promeni, javićemo ti.', blank: true },
  { page: 'prijava', key: 'signup_again', label: 'Dugme za novu prijavu', type: 'text', def: 'Prijavi još nekog' },
  { page: 'prijava', key: 'signup_pay_title', label: 'Uputstvo za uplatu: naslov', type: 'text', def: 'Uputstvo za uplatu kotizacije' },
  { page: 'prijava', key: 'signup_pay_recipient', label: 'Uplata: primalac', type: 'text', def: '', hint: 'Ako su primalac i račun prazni, prikazuje se samo poruka da ćemo javiti uputstvo telefonom.' },
  { page: 'prijava', key: 'signup_pay_account', label: 'Uplata: broj računa', type: 'text', def: '' },
  { page: 'prijava', key: 'signup_pay_purpose', label: 'Uplata: svrha uplate', type: 'text', def: 'Kotizacija {ime}, {trka}', hint: 'U tekstu se automatski zamenjuju {ime} (ime i prezime trkača) i {trka} (izabrana distanca).' },
  { page: 'prijava', key: 'signup_pay_note', label: 'Uplata: dodatna napomena', type: 'textarea', def: 'Sačuvaj potvrdu o uplati. Kada uplatu potvrdimo, tvoj status postaje „Spreman“.' },
  { page: 'prijava', key: 'signup_pay_phone', label: 'Uplata: poruka dok račun nije unet', type: 'text', def: 'Uputstvo za uplatu poslaćemo ti na broj telefona koji si ostavio.' },
  { page: 'prijava', key: 'signup_steps_eyebrow', label: 'Koraci: mala oznaka', type: 'text', def: 'Šta sledi posle prijave' },
  { page: 'prijava', key: 'signup_steps_title', label: 'Koraci: naslov', type: 'text', def: 'Od prijave do starta' },
  list('prijava', 'signup_steps', 'Koraci', [{ k: 'title', label: 'Naziv', type: 'text' }, { k: 'text', label: 'Opis', type: 'textarea' }, icon], [
    { title: 'Prijavljen', text: 'Primili smo tvoju prijavu i dobijaš uputstvo za uplatu.', icon: 'clipboard-check' },
    { title: 'Uplata potvrđena', text: 'Organizator proverava uplatu i potvrđuje tvoje mesto.', icon: 'coins' },
    { title: 'Spreman', text: 'Preuzimaš startni paket i vidimo se na startu!', icon: 'run' },
  ], 'Dodaj korak', 'Ako obrišeš sve, odeljak se ne prikazuje.'),
  { page: 'prijava', key: 'signup_photo_show', label: 'Prikaži fotografiju pri dnu', type: 'toggle', def: '1' },
  { page: 'prijava', key: 'signup_photo_img', label: 'Fotografija pri dnu stranice', type: 'image', def: '/img/pejzaz-zalazak.svg' },
  // Nazivi polja i poruke (na slanje i proveru podataka ne utiču)
  { page: 'prijava', key: 'signup_l_first', label: 'Polje: ime', type: 'text', def: 'Ime' },
  { page: 'prijava', key: 'signup_p_first', label: 'Nagoveštaj: ime', type: 'text', def: 'Unesi ime' },
  { page: 'prijava', key: 'signup_l_last', label: 'Polje: prezime', type: 'text', def: 'Prezime' },
  { page: 'prijava', key: 'signup_p_last', label: 'Nagoveštaj: prezime', type: 'text', def: 'Unesi prezime' },
  { page: 'prijava', key: 'signup_l_age', label: 'Polje: godine', type: 'text', def: 'Godine' },
  { page: 'prijava', key: 'signup_p_age', label: 'Nagoveštaj: godine', type: 'text', def: 'Koliko imaš godina' },
  { page: 'prijava', key: 'signup_l_gender', label: 'Polje: pol', type: 'text', def: 'Pol' },
  { page: 'prijava', key: 'signup_l_male', label: 'Pol: muški', type: 'text', def: 'Muški' },
  { page: 'prijava', key: 'signup_l_female', label: 'Pol: ženski', type: 'text', def: 'Ženski' },
  { page: 'prijava', key: 'signup_l_shirt', label: 'Polje: majica', type: 'text', def: 'Veličina majice' },
  { page: 'prijava', key: 'signup_l_phone', label: 'Polje: telefon', type: 'text', def: 'Broj telefona' },
  { page: 'prijava', key: 'signup_p_phone', label: 'Nagoveštaj: telefon', type: 'text', def: 'npr. 060 123 4567' },
  { page: 'prijava', key: 'signup_err_invalid', label: 'Greška: nepotpuni podaci', type: 'text', def: 'Proveri unete podatke. Sva polja su obavezna.' },
  { page: 'prijava', key: 'signup_err_phone', label: 'Greška: telefon', type: 'text', def: 'Broj telefona nije ispravan.' },
  { page: 'prijava', key: 'signup_err_age', label: 'Greška: godine', type: 'text', def: 'Unesi godine između 3 i 99.' },
  { page: 'prijava', key: 'signup_err_distance', label: 'Greška: trka', type: 'text', def: 'Izabrana trka trenutno nije u ponudi. Izaberi drugu.' },
  { page: 'prijava', key: 'signup_err_shirt', label: 'Greška: majica', type: 'text', def: 'Izaberi veličinu majice.' },
  { page: 'prijava', key: 'signup_err_consent', label: 'Greška: saglasnost', type: 'text', def: 'Za prijavu je potrebna saglasnost.' },
  { page: 'prijava', key: 'signup_err_duplicate', label: 'Greška: već prijavljen', type: 'text', def: 'Ovaj trkač je već prijavljen na ovu trku.' },
  { page: 'prijava', key: 'signup_err_closed', label: 'Greška: prijave zatvorene', type: 'text', def: 'Prijave trenutno nisu otvorene.' },
  { page: 'prijava', key: 'signup_err_db', label: 'Greška: tehnički problem', type: 'text', def: 'Došlo je do greške. Pokušaj ponovo ili nam se javi.' },

  // ---- Postani partner
  { page: 'partneri', key: 'partners_hero_img', label: 'Pozadina na vrhu stranice', type: 'image', def: '/img/pejzaz-zalazak.svg' },
  { page: 'partneri', key: 'partners_hero_text', label: 'Kratak tekst ispod naslova', type: 'textarea', def: 'Budi deo priče koja okuplja trkače, porodice i celo selo.' },
  { page: 'partneri', key: 'partners_eyebrow', label: 'Mala oznaka iznad naslova', type: 'text', def: 'Zašto sa nama' },
  { page: 'partneri', key: 'partners_title', label: 'Naslov', type: 'text', def: 'Tvoj brend na stazi, među ljudima.' },
  { page: 'partneri', key: 'partners_text', label: 'Uvodni tekst', type: 'textarea', def: 'Omoljački letnji galop okuplja trkače, porodice i posetioce iz Omoljice, Pančeva i okoline. Partnerstvom podržavaš trku i postaješ vidljiv svima koji dolaze. Rado ćemo se dogovoriti o saradnji po meri tvoje firme.' },
  list('partneri', 'partners_benefits', 'Šta partner dobija', [{ k: 'title', label: 'Naziv', type: 'text' }, { k: 'text', label: 'Opis', type: 'textarea' }, icon], [
    { title: 'Logo na sajtu', text: 'Logo i naziv firme na naslovnoj strani sajta, uz vezu do vašeg sajta po dogovoru.', icon: 'world' },
    { title: 'Prisustvo na dan trke', text: 'Baner na startno-ciljnoj zoni i mesto za štand ili promociju proizvoda.', icon: 'flag' },
    { title: 'Startni paket', text: 'Letak, uzorak ili promotivni materijal u startnom paketu svakog učesnika.', icon: 'gift' },
    { title: 'Društvene mreže', text: 'Zahvalnica i objave na profilima trke pre, tokom i posle događaja.', icon: 'brand-instagram' },
  ], 'Dodaj stavku', 'Prilagodi ono što stvarno nudite.'),
  { page: 'partneri', key: 'partners_cta_title', label: 'Poziv: naslov', type: 'text', def: 'Hoćeš da budeš partner?' },
  { page: 'partneri', key: 'partners_cta_text', label: 'Poziv: tekst', type: 'text', def: 'Javi nam se i dogovorićemo saradnju koja odgovara tebi.' },

  // ---- Pravila trke
  { page: 'pravila', key: 'rules_hero_text', label: 'Kratak tekst ispod naslova', type: 'textarea', def: 'Kratak pravilnik trke. Prijavom prihvataš sva pravila navedena ispod.' },
  list('pravila', 'rules_sections', 'Odeljci pravila', [{ k: 'title', label: 'Naslov', type: 'text' }, { k: 'text', label: 'Tekst (novi red = nov pasus)', type: 'textarea' }], [
    { title: 'Organizator i trka', text: 'Omoljački letnji galop organizuje {organizator}. Trka se održava u Omoljici (Pančevo) na distancama navedenim na stranici Trke. Datum i vreme starta po trkama objavljuju se na sajtu. Pitanja šalji na {email}.' },
    { title: 'Ko može da trči', text: 'Na trku se može prijaviti svako ko je zdrav i spreman za izabranu distancu. Preporučujemo lekarski pregled pre trke. Svako trči na sopstvenu odgovornost.\nMaloletni učesnici trče uz saglasnost roditelja ili staratelja, koja se daje pri prijavi. Na dečijoj trci deca trče uz pratnju odrasle osobe po potrebi.' },
    { title: 'Prijava i kotizacija', text: 'Prijava se vrši preko ovog sajta. Prijava dobija status „Prijavljen“, a posle potvrđene uplate kotizacije status postaje „Spreman“. Mesto na trci je obezbeđeno tek posle uplate.\nKotizacija se ne vraća, osim ako organizator otkaže trku. Prenos startnog broja na drugu osobu nije dozvoljen.' },
    { title: 'Startni broj i startni paket', text: 'Svaki učesnik dobija startni broj za svoju trku. Broj se nosi na grudima, vidljiv i neizmenjen, tokom cele trke. Startni paket se preuzima na mestu i u vreme koje objavi organizator, uz ličan dokument.' },
    { title: 'Staza i vremenski limit', text: 'Staza je obeležena i dostupna u obliku GPX fajla na stranici svake trke. Zabranjeno je skraćivanje staze. Vremenski limit za završetak naveden je uz svaku trku. Učesnik koji odustane javlja to najbližem redaru ili kontrolnoj tački.' },
    { title: 'Bezbednost i medicinska pomoć', text: 'Na stazi su organizovane tačke osveženja i medicinska pomoć. Učesnici poštuju uputstva redara i saobraćajna pravila na delovima staze gde saobraćaj nije obustavljen. Učesnik koji oseti tegobe odmah staje i traži pomoć.' },
    { title: 'Šta nije dozvoljeno', text: 'Nije dozvoljeno pratiti trkače biciklom, rolerima, trotinetom ili motornim vozilom, kao ni trčanje sa kućnim ljubimcima ili kolicima, osim ako organizator drugačije najavi. Smeće se baca samo na označena mesta.' },
    { title: 'Vremenski uslovi i otkazivanje', text: 'Zbog vrućina i drugih uslova organizator može da promeni vreme starta, skrati stazu ili otkaže trku iz bezbednosnih razloga ili više sile. O svakoj promeni obaveštavamo na sajtu i društvenim mrežama.' },
    { title: 'Kategorije i nagrade', text: 'Rezultati se vode po trkama, polu i starosnim kategorijama prikazanim u dashboardu organizatora. Nagrade i način dodele objavljuju se na stranici Nagrade.' },
    { title: 'Fotografije i snimci', text: 'Na trci se fotografiše i snima. Prijavom pristaješ da fotografije i snimci događaja budu objavljeni na sajtu i društvenim mrežama trke. Podaci o prijavi se obrađuju prema Politici privatnosti.' },
    { title: 'Prihvatanje pravila', text: 'Prijavom na trku potvrđuješ da si pročitao ova pravila i da ih prihvataš. Organizator zadržava pravo da pravila dopuni, a izmene se objavljuju na ovoj stranici.' },
  ], 'Dodaj odeljak', 'Predlog teksta. Prilagodi ga svojoj trci i proveri sa organizatorom pre objave. Možeš da koristiš {organizator} i {email}.'),

  // ---- Politika privatnosti
  { page: 'privatnost', key: 'privacy_hero_text', label: 'Kratak tekst ispod naslova', type: 'textarea', def: 'Kako čuvamo i koristimo podatke koje nam ostaviš pri prijavi.' },
  { page: 'privatnost', key: 'privacy_org', label: 'Naziv organizatora (koristi se i u Pravilima trke)', type: 'text', def: 'Organizator Omoljačkog letnjeg galopa', hint: 'Unesi pun naziv udruženja ili firme koja organizuje trku. Tekst ispod je predlog: pre objave ga proveri sa pravnikom.' },
  list('privatnost', 'privacy_sections', 'Odeljci', [{ k: 'title', label: 'Naslov', type: 'text' }, { k: 'text', label: 'Tekst (novi red = nov pasus)', type: 'textarea' }], [
    { title: 'Ko obrađuje podatke', text: 'Rukovalac podacima je {organizator}, Omoljica, Pančevo. Kontakt za sva pitanja o podacima: {email}.' },
    { title: 'Koje podatke prikupljamo', text: 'Pri prijavi: ime i prezime, godine, pol, broj telefona, veličina majice, izabrana trka i vreme prijave. Uz prijavu vodimo i evidenciju o uplati kotizacije. Preko kontakt obrasca: ime, e-adresa i sadržaj poruke.' },
    { title: 'Zašto ih koristimo', text: 'Podatke koristimo samo za organizaciju trke: evidenciju prijava, razvrstavanje po kategorijama, potvrdu uplate kotizacije, javljanje učesnicima u vezi sa trkom i objavu rezultata.' },
    { title: 'Pravni osnov', text: 'Podatke obrađujemo na osnovu tvoje saglasnosti, koju daješ pri prijavi. Za maloletne učesnike saglasnost daje roditelj ili staratelj.' },
    { title: 'Ko ima pristup', text: 'Podacima pristupaju samo ovlašćena lica organizatora. Ne prodajemo ih i ne objavljujemo spisak prijavljenih sa brojevima telefona. Sajt i baza podataka rade na infrastrukturi kompanije Cloudflare. U rezultatima trke mogu biti objavljeni ime, prezime, distanca i ostvareno vreme.' },
    { title: 'Koliko dugo čuvamo podatke', text: 'Podatke čuvamo do završetka trke i obrade rezultata, a najduže godinu dana posle toga, osim ako zakon nalaže drugačije.' },
    { title: 'Tvoja prava', text: 'Imaš pravo da zatražiš uvid u svoje podatke, njihovu ispravku ili brisanje, da povučeš saglasnost i da podneseš pritužbu Povereniku za informacije od javnog značaja i zaštitu podataka o ličnosti (poverenik.rs). Zahtev pošalji na {email}.' },
  ], 'Dodaj odeljak', 'Možeš da koristiš {organizator} i {email}, zamenjuju se automatski.'),

  // ---- Opšte
  { page: 'opste', key: 'site_logo', label: 'Logo za svetlu podlogu (zaglavlje)', type: 'image', png: true, def: '/img/logo-tamni.png', hint: 'Najbolje kvadratan PNG sa providnom pozadinom.' },
  { page: 'opste', key: 'site_logo_light', label: 'Logo za tamnu podlogu (futer i meni na telefonu)', type: 'image', png: true, def: '/img/logo-svetli.png' },
  { page: 'opste', key: 'site_brand', label: 'Naziv pored logotipa (novi red = prelom reda)', type: 'textarea', def: 'Omoljački\nletnji galop', hint: 'Naziv izdanja u naslovu kartice pregledača menja se u „Trka“ → „Naziv trke“.' },
  list('opste', 'site_nav', 'Stavke menija', linkCols, nav, 'Dodaj stavku', 'Isti meni se prikazuje u zaglavlju, na telefonu i u futeru. Adresa je npr. /trke ili https://… Stavku skloniš tako što je obrišeš, a stranica i dalje postoji.'),
  { page: 'opste', key: 'btn_signup', label: 'Dugme za prijavu', type: 'text', def: 'Prijavi se' },
  { page: 'opste', key: 'btn_signup_closed', label: 'Napomena dok su prijave zatvorene', type: 'text', def: 'Prijave uskoro' },
  { page: 'opste', key: 'footer_nav_title', label: 'Futer: naslov iznad menija', type: 'text', def: 'Navigacija' },
  { page: 'opste', key: 'footer_races_title', label: 'Futer: naslov iznad trka', type: 'text', def: 'Trke', hint: 'Spisak trka se pravi sam, prema trkama iz odeljka „Trka“.' },
  { page: 'opste', key: 'footer_links_title', label: 'Futer: naslov iznad korisnih linkova', type: 'text', def: 'Korisni linkovi' },
  list('opste', 'footer_links', 'Futer: korisni linkovi', linkCols, footerLinks, 'Dodaj link'),
  { page: 'opste', key: 'footer_contact_title', label: 'Futer: naslov iznad kontakta', type: 'text', def: 'Kontakt' },
  { page: 'opste', key: 'site_location', label: 'Lokacija', type: 'text', blank: true, def: 'Omoljica, Pančevo' },
  { page: 'opste', key: 'site_email', label: 'E-pošta', type: 'text', blank: true, def: '' },
  { page: 'opste', key: 'site_phone', label: 'Telefon', type: 'text', blank: true, def: '', hint: 'Prazna polja se ne prikazuju na sajtu.' },
  { page: 'opste', key: 'site_instagram', label: 'Instagram (samo ime naloga, bez @)', type: 'text', blank: true, def: 'omo_letnji_galop' },
  { page: 'opste', key: 'site_facebook', label: 'Facebook (cela adresa)', type: 'text', blank: true, def: '' },
  { page: 'opste', key: 'site_tiktok', label: 'TikTok (cela adresa)', type: 'text', blank: true, def: '' },
  { page: 'opste', key: 'site_youtube', label: 'YouTube (cela adresa)', type: 'text', blank: true, def: '' },
  { page: 'opste', key: 'site_tagline', label: 'Rečenica u dnu stranice', type: 'text', blank: true, def: 'Svaka trka je priča.' },
];

/** Fotografija jedne trke: race_<slug>_img. Vraća slug ili null. */
export const raceImageSlug = (key: string): string | null => /^race_([a-z0-9-]+)_img$/.exec(key)?.[1] ?? null;

export const imageKeys = new Set(FIELDS.filter((f) => f.type === 'image').map((f) => f.key));
export const listFields = FIELDS.filter((f) => f.type === 'list');
export const fieldByKey = new Map(FIELDS.map((f) => [f.key, f]));

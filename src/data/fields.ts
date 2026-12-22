// Polja koja se mogu menjati iz dashboarda (Sadržaj). Podrazumevani tekst/slika važe dok se polje ne izmeni.
export type Field = {
  page: string;
  key: string; // samo slova, brojevi i _
  label: string;
  type: 'text' | 'textarea' | 'image';
  def: string;
  hint?: string;
};

export const PAGES: Record<string, string> = {
  pocetna: 'Početna',
  'o-nama': 'O nama',
};

export const FIELDS: Field[] = [
  // ---- Početna
  { page: 'pocetna', key: 'home_hero_img', label: 'Pozadina na vrhu stranice', type: 'image', def: '/img/hero-park.svg', hint: 'Široka fotografija, najbolje horizontalna.' },
  { page: 'pocetna', key: 'home_hero_lead', label: 'Kratak tekst ispod naslova', type: 'textarea', def: 'Jedno leto, jedno selo, jedna staza. Dođi da trčiš, da se družiš i da osetiš kako se u Omoljici galopira.' },
  { page: 'pocetna', key: 'home_about_img', label: 'Fotografija pored uvodnog teksta', type: 'image', def: '/img/road.svg' },
  { page: 'pocetna', key: 'home_about_eyebrow', label: 'Mala oznaka iznad naslova', type: 'text', def: 'O Omoljačkom letnjem galopu' },
  { page: 'pocetna', key: 'home_about_title', label: 'Naslov uvodnog dela', type: 'text', def: 'Omoljački letnji galop je više od trke, to je slavlje.' },
  { page: 'pocetna', key: 'home_about_strong', label: 'Uvodni pasus (istaknut)', type: 'textarea', def: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore.' },
  { page: 'pocetna', key: 'home_about_body', label: 'Uvodni pasus (običan)', type: 'textarea', def: 'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore.' },
  { page: 'pocetna', key: 'home_strip_img', label: 'Pozadina trake „Jesi li spreman?“', type: 'image', def: '/img/strip.svg' },
  { page: 'pocetna', key: 'home_strip_title', label: 'Naslov trake', type: 'text', def: 'Medalje, pehari i još više. Jesi li spreman?' },
  { page: 'pocetna', key: 'home_awards_img', label: 'Pozadina odeljka o nagradama', type: 'image', def: '/img/rain.svg' },
  { page: 'pocetna', key: 'home_awards_title', label: 'Naslov odeljka o nagradama', type: 'text', def: 'Vrhunski izazov, vrhunska nagrada!' },
  { page: 'pocetna', key: 'home_awards_text', label: 'Tekst odeljka o nagradama', type: 'textarea', def: 'Osvoji stazu i nagrade koje slave tvoj trud i brzinu.' },

  // ---- O nama
  { page: 'o-nama', key: 'about_hero_img', label: 'Pozadina na vrhu stranice', type: 'image', def: '/img/hero-park.svg' },
  { page: 'o-nama', key: 'about_hero_title', label: 'Naslov (novi red = prelom reda)', type: 'textarea', def: 'Priča o\nOmoljačkom letnjem galopu' },
  { page: 'o-nama', key: 'about_hero_text', label: 'Kratak tekst ispod naslova', type: 'textarea', def: 'Trka koja je počela kao poziv komšijama da zajedno istrče kroz selo, a izrasla u praznik trčanja u Omoljici.' },
  { page: 'o-nama', key: 'about_who_eyebrow', label: 'Mala oznaka iznad naslova', type: 'text', def: 'Ko smo mi' },
  { page: 'o-nama', key: 'about_who_title', label: 'Naslov', type: 'text', def: 'Trka koju su napravili ljudi iz Omoljice.' },
  { page: 'o-nama', key: 'about_who_p1', label: 'Prvi pasus', type: 'textarea', def: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.' },
  { page: 'o-nama', key: 'about_who_p2', label: 'Drugi pasus', type: 'textarea', def: 'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.' },
  { page: 'o-nama', key: 'about_who_p3', label: 'Treći pasus', type: 'textarea', def: 'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.' },
  { page: 'o-nama', key: 'about_photo_img', label: 'Velika fotografija pored teksta', type: 'image', def: '/img/road.svg', hint: 'Najbolje uspravna ili kvadratna.' },
  { page: 'o-nama', key: 'about_history_title', label: 'Naslov istorije', type: 'text', def: 'Od prvog starta do četvrtog izdanja.' },
  { page: 'o-nama', key: 'about_strip_title', label: 'Naslov trake pri dnu', type: 'text', def: 'Budi deo četvrtog galopa.' },
];

export const imageKeys = new Set(FIELDS.filter((f) => f.type === 'image').map((f) => f.key));
export const fieldByKey = new Map(FIELDS.map((f) => [f.key, f]));

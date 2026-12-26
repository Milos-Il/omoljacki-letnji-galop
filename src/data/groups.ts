import { FIELDS, type Field } from './fields';

// Kako se polja jedne strane grupišu u editoru (Sadržaj). Polje ide u prvu celinu čiji početak ključa odgovara;
// novo polje koje nigde ne spada završava u celini „Ostalo“, pa se ne može izgubiti.
type Group = { title: string; icon: string; sub: string; keys: string[] };
const g = (title: string, icon: string, sub: string, ...keys: string[]): Group => ({ title, icon, sub, keys });
const hero = (prefix: string, sub = 'Naslov, tekst i pozadina') => g('Vrh stranice', 'photo', sub, `${prefix}_hero`);

const GROUPS: Record<string, Group[]> = {
  pocetna: [
    hero('home'),
    g('O trci', 'info-circle', 'Predstavljanje trke i broj prijavljenih', 'home_about', 'home_runners'),
    g('Odbrojavanje', 'clock', 'Naslov i poruke', 'home_count'),
    g('Trke', 'run', 'Naslov iznad trka', 'home_races'),
    g('Sponzori i partneri', 'heart-handshake', 'Nazivi i logotipi', 'home_sponsors'),
    g('Startni paket', 'gift', 'Fotografija i šta trkači dobijaju', 'home_pack'),
    g('Nagrade', 'trophy', 'Tekst, fotografija i istaknute nagrade', 'home_awards'),
    g('Traka „Jesi li spreman?“', 'flag', 'Naslov i pozadina trake', 'home_strip'),
  ],
  'o-nama': [
    hero('about'),
    g('Ko smo mi', 'users', 'Tekst i fotografija', 'about_who', 'about_photo'),
    g('Brojke', 'chart-bar', 'Istaknuti brojevi', 'about_stats'),
    g('Istorija', 'history', 'Dosadašnja izdanja', 'about_history', 'about_timeline'),
    g('Vrednosti', 'heart', 'Zašto trčimo', 'about_values'),
    g('Tim', 'users-group', 'Ljudi iza trke', 'about_team'),
    g('Traka pri dnu', 'flag', 'Naslov trake', 'about_strip'),
  ],
  trke: [
    hero('races'),
    g('Spisak trka', 'run', 'Naslov iznad spiska', 'races_list'),
    g('Šta je uključeno', 'checklist', 'Uz svaku trku', 'races_incl'),
    g('Raspored dana trke', 'clock', 'Satnica', 'schedule'),
    g('Poziv na kontakt', 'message', 'Tekst i fotografija pri dnu', 'races_cta'),
    g('Stranica svake trke', 'file-description', 'Zajednički naslovi i poruke', 'rp_'),
  ],
  nagrade: [hero('awards'), g('Nagrade', 'trophy', 'Naslov, lista i napomena', 'awards')],
  rezultati: [hero('results', 'Kratak tekst i pozadina'), g('Izdanja', 'history', 'Arhiva rezultata', 'results')],
  kontakt: [
    hero('contact', 'Kratak tekst i pozadina'),
    g('Obrazac za poruku', 'mail', 'Naslovi iznad obrasca', 'contact_form'),
    g('Česta pitanja', 'help-circle', 'Pitanja i odgovori', 'contact_faq'),
  ],
  prijava: [
    hero('signup'),
    g('Obrazac za prijavu', 'clipboard-list', 'Veličine majica i saglasnost', 'signup_shirts', 'signup_consent'),
    g('Poruka posle prijave', 'circle-check', 'Šta trkač vidi kad se prijavi', 'signup_ok'),
    g('Uputstvo za uplatu', 'cash', 'Primalac, račun i svrha', 'signup_pay'),
  ],
  partneri: [
    hero('partners', 'Kratak tekst i pozadina'),
    g('Zašto sa nama', 'heart-handshake', 'Uvod i pogodnosti', 'partners_eyebrow', 'partners_title', 'partners_text', 'partners_benefits'),
    g('Poziv partnerima', 'message', 'Naslov i tekst pri dnu', 'partners_cta'),
  ],
  pravila: [hero('rules', 'Kratak tekst'), g('Odeljci pravila', 'list-details', 'Naslovi i tekstovi', 'rules')],
  privatnost: [hero('privacy', 'Kratak tekst'), g('Organizator', 'building', 'Koristi se i u Pravilima trke', 'privacy_org'), g('Odeljci', 'list-details', 'Naslovi i tekstovi', 'privacy')],
  opste: [
    g('Logo i naziv', 'photo', 'Zaglavlje, futer i meni', 'site_logo', 'site_brand'),
    g('Meni', 'menu-2', 'Stavke i redosled', 'site_nav'),
    g('Dugme za prijavu', 'pointer', 'Tekst dugmeta na celom sajtu', 'btn_signup'),
    g('Kontakt', 'address-book', 'Lokacija, e-pošta i telefon', 'site_location', 'site_email', 'site_phone'),
    g('Društvene mreže', 'share', 'Instagram, Facebook, TikTok, YouTube', 'site_instagram', 'site_facebook', 'site_tiktok', 'site_youtube'),
    g('Futer', 'layout-bottombar', 'Naslovi, linkovi i rečenica pri dnu', 'footer_', 'site_tagline'),
  ],
};

/** Celine jedne strane, sa poljima redom iz fields.ts. */
export function groupsFor(page: string): { title: string; icon: string; sub: string; fields: Field[] }[] {
  const left = FIELDS.filter((f) => f.page === page);
  const out = (GROUPS[page] ?? []).map((grp) => {
    const mine = left.filter((f) => grp.keys.some((k) => f.key.startsWith(k)));
    mine.forEach((f) => left.splice(left.indexOf(f), 1));
    return { title: grp.title, icon: grp.icon, sub: grp.sub, fields: mine };
  });
  if (left.length) out.push({ title: 'Ostalo', icon: 'dots', sub: 'Ostala polja', fields: left });
  return out.filter((x) => x.fields.length);
}

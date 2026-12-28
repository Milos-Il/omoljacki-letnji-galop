import { FIELDS, type Field } from './fields';

// Kako se polja jedne strane grupišu u editoru (Sadržaj). Polje ide u prvu celinu čiji početak ključa odgovara;
// novo polje koje nigde ne spada završava u celini „Ostalo“, pa se ne može izgubiti.
// Ključ sa „$“ na kraju znači tačno to polje.
type Group = { title: string; icon: string; sub: string; keys: string[] };
const g = (title: string, icon: string, sub: string, ...keys: string[]): Group => ({ title, icon, sub, keys });
const hero = (prefix: string, sub = 'Naslov, tekst i pozadina') => g('Vrh stranice', 'photo', sub, `${prefix}_hero`);

const GROUPS: Record<string, Group[]> = {
  pocetna: [
    hero('home'),
    g('O trci', 'info-circle', 'Predstavljanje trke i broj prijavljenih', 'home_about', 'home_runners'),
    g('Odbrojavanje', 'clock', 'Naslov i poruke', 'home_count'),
    g('Trke', 'run', 'Naslov iznad trka', 'home_races'),
    g('Startni paket', 'gift', 'Fotografija i šta trkači dobijaju', 'home_pack'),
    g('Nagrade', 'trophy', 'Tekst, fotografija i istaknute nagrade', 'home_awards'),
    g('Traka „Jesi li spreman?“', 'flag', 'Naslov i pozadina trake', 'home_strip'),
  ],
  sponzori: [
    g('Spisak sponzora', 'heart-handshake', 'Nazivi, logotipi, adrese i redosled', 'home_sponsors$'),
    g('Odeljak na početnoj strani', 'home', 'Prikaz, naslov i veza ka stranici Postani partner', 'home_sponsors_'),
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
  nagrade: [hero('awards'), g('Nagrade', 'trophy', 'Naslov i lista', 'awards_eyebrow', 'awards_title', 'awards_list', 'awards_empty', 'awards_note'), g('Medalja', 'medal', 'Tekst i fotografija', 'awards_medal')],
  rezultati: [
    hero('results'),
    g('Izbor i pretraga', 'search', 'Opis, natpisi i poruke iznad tabele', 'results_intro', 'results_l_', 'results_all_', 'results_p_', 'results_none', 'results_reset'),
    g('Ispod tabele', 'table', 'Strane, napomena, oznake i izvor', 'results_prev', 'results_next', 'results_info', 'results_status', 'results_source'),
    g('Dok nema rezultata', 'hourglass', 'Ikonica i naslov poruke', 'results_empty'),
    g('Ostala izdanja', 'history', 'Godine čiji rezultati nisu u sistemu', 'results'),
  ],
  galerija: [hero('gallery'), g('Albumi', 'photo', 'Naslovi, filter i poruke', 'gallery')],
  kontakt: [
    hero('contact', 'Kratak tekst i pozadina'),
    g('Kontakt podaci', 'address-book', 'Naslov iznad podataka', 'contact_info'),
    g('Obrazac za poruku', 'mail', 'Naslovi, polja i poruke', 'contact_form', 'contact_l_', 'contact_p_', 'contact_btn', 'contact_sent', 'contact_err'),
    g('Česta pitanja', 'help-circle', 'Pitanja i odgovori', 'contact_faq'),
    g('Poziv partnerima', 'heart-handshake', 'Traka pri dnu', 'contact_partner'),
  ],
  prijava: [
    hero('signup'),
    g('Obrazac za prijavu', 'clipboard-list', 'Naslovi, veličine majica i saglasnost', 'signup_shirts', 'signup_consent', 'signup_race', 'signup_data', 'signup_btn', 'signup_closed'),
    g('Pregled „Tvoja prijava“', 'receipt', 'Izabrana trka i šta je uključeno', 'signup_sum', 'signup_incl'),
    g('Posle prijave', 'circle-check', 'Potvrda i startni broj', 'signup_ok', 'signup_bib', 'signup_again'),
    g('Uputstvo za uplatu', 'cash', 'Primalac, račun, svrha i kopiranje', 'signup_pay', 'signup_copy'),
    g('IPS QR kod', 'qrcode', 'Kod za plaćanje telefonom', 'signup_qr'),
    g('Koraci i fotografija', 'list-check', 'Odeljak ispod obrasca', 'signup_steps', 'signup_photo'),
    g('Nazivi polja', 'forms', 'Natpisi i nagoveštaji u poljima', 'signup_l_', 'signup_p_'),
    g('Poruke o greškama', 'alert-circle', 'Kad prijava ne prođe', 'signup_err'),
  ],
  partneri: [
    hero('partners'),
    g('Zašto sa nama', 'heart-handshake', 'Uvod, fotografija i pogodnosti', 'partners_eyebrow', 'partners_title', 'partners_text', 'partners_photo', 'partners_benefits'),
    g('Poziv partnerima', 'message', 'Tekst, dugme i fotografija pri dnu', 'partners_cta'),
  ],
  pravila: [hero('rules'), g('Odeljci pravila', 'list-details', 'Naslovi i tekstovi', 'rules_sections'), g('Sadržaj sa strane', 'layout-sidebar', 'Natpisi i fotografija', 'rules_')],
  privatnost: [hero('privacy'), g('Organizator', 'building', 'Koristi se i u Pravilima trke', 'privacy_org'), g('Odeljci', 'list-details', 'Naslovi i tekstovi', 'privacy_sections'), g('Fotografija', 'photo', 'Sa strane teksta', 'privacy_photo')],
  greska: [hero('nf'), g('Dugme i veze', 'link', 'Šta se nudi posetiocu', 'nf_')],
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
    const mine = left.filter((f) => grp.keys.some((k) => (k.endsWith('$') ? f.key === k.slice(0, -1) : f.key.startsWith(k))));
    mine.forEach((f) => left.splice(left.indexOf(f), 1));
    return { title: grp.title, icon: grp.icon, sub: grp.sub, fields: mine };
  });
  // Google i deljenje: isto na svakoj strani, uvek na kraju
  const seo = left.filter((f) => f.key.startsWith('seo_'));
  seo.forEach((f) => left.splice(left.indexOf(f), 1));
  out.push({ title: 'Google i deljenje', icon: 'world-search', sub: 'Naslov, opis i slika za pretragu i mreže', fields: seo });
  if (left.length) out.push({ title: 'Ostalo', icon: 'dots', sub: 'Ostala polja', fields: left });
  return out.filter((x) => x.fields.length);
}

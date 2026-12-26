// Centralno mesto za podatke sajta. Kasnije se trke, datum i prijave
// čitaju iz baze (admin dashboard), a ovde ostaje samo ono što je stalno.

export const site = {
  name: 'Omoljački letnji galop',
  edition: 4,
  year: 2027,
  // ISO datum, npr. '2027-07-17T10:00:00+02:00'. Dok je null, sajt prikazuje "Uskoro".
  raceDate: null as string | null,
  // Kada admin otvori prijave, ovo postaje true (kasnije iz baze).
  registrationOpen: false,
};

// Početni meni i linkovi u futeru. Menjaju se u panelu: Sadržaj → Opšte.
export const nav = [
  { href: '/', label: 'Početna' },
  { href: '/o-nama', label: 'O nama' },
  { href: '/trke', label: 'Trke' },
  { href: '/nagrade', label: 'Nagrade' },
  { href: '/rezultati', label: 'Rezultati' },
  { href: '/galerija', label: 'Galerija' },
  { href: '/kontakt', label: 'Kontakt' },
];

export const footerLinks = [
  { href: '/#startni-paket', label: 'Startni paket' },
  { href: '/kontakt#povratne-informacije', label: 'Povratne informacije' },
  { href: '/postani-partner', label: 'Postani partner' },
  { href: '/pravila', label: 'Pravila trke' },
  { href: '/privatnost', label: 'Politika privatnosti' },
];

export type Race = {
  id?: number; // id iz baze (kada je dostupna)
  slug: string;
  big: string;
  label: string;
  distance: string;
  cutoff: string;
  fee: string | null; // null = "Uskoro"
  amount?: number | null; // kotizacija u dinarima
  visible?: boolean; // false = sakrivena sa sajta
};

export const races: Race[] = [
  { slug: '5km', big: '5 km', label: 'Rekreativna trka', distance: '5 km', cutoff: '1,5 sata', fee: null },
  { slug: '10km', big: '10 km', label: 'Trka na 10 km', distance: '10 km', cutoff: '2 sata', fee: null },
  { slug: '21km', big: '21 km', label: 'Polumaraton', distance: '21,0975 km', cutoff: '4 sata', fee: null },
  { slug: 'deca', big: 'Deca', label: 'Dečija trka', distance: '500 m', cutoff: '30 min', fee: null },
];

export const sponsors = [
  'Agro Plus', 'omo pek', 'TAMIŠ', 'FitZona', 'Banatski dom',
  'PANČEVO MED', 'Leto Farm', 'DUNAV TRANS', 'Runko', 'Galop Pekara',
];

export const pack = [
  { icon: 'shirt', title: 'Majica finišera', text: 'Prozračna službena majica u boji ovogodišnje trke.' },
  { icon: 'shopping-bag', title: 'Kesa sa poklonima', text: 'Uzorci i vaučeri naših partnera.' },
  { icon: 'medal', title: 'Jedinstvena medalja', text: 'U obliku potkovice, sa ugraviranom distancom.' },
  { icon: 'number', title: 'Startni broj', text: 'Lični broj sa čipom i sigurnosnim iglama.' },
  { icon: 'map-2', title: 'Mapa staze', text: 'Tačke osveženja, toaleti i navijačke zone.' },
  { icon: 'bolt', title: 'Energetska pločica', text: 'Ovas i med za snagu na stazi.' },
  { icon: 'bottle', title: 'Energetski napitak', text: 'Hladan, na svakoj tački osveženja.' },
  { icon: 'apple', title: 'Voće i voda', text: 'Banane, narandže i voda čekaju u cilju.' },
];

export const included = [
  { icon: 'clock-bolt', title: 'Merenje čipom', text: 'Tačno vreme za svakog trkača' },
  { icon: 'bottle', title: 'Tačke osveženja', text: 'Voda i napici duž staze' },
  { icon: 'first-aid-kit', title: 'Medicinska podrška', text: 'Tim na stazi i u cilju' },
  { icon: 'medal', title: 'Medalja za sve', text: 'Za svakog ko stigne do cilja' },
];

export const stats = [
  { big: '2024', label: 'Prvo izdanje', icon: 'calendar' },
  { big: '4.', label: 'Izdanje 2027', icon: 'trophy' },
  { big: '4', label: 'Distance', icon: 'route' },
  { big: '500+', label: 'Trkača lane', icon: 'users-group' },
];

export const timeline = [
  { year: '2024. Prvi galop', text: 'Prvo izdanje sa dve distance i desetinama trkača.' },
  { year: '2025. Dečija trka', text: 'Dodali smo stazu za najmlađe i prvi put podelili medalje svima.' },
  { year: '2026. Polumaraton', text: 'Staza od 21 km i merenje čipom za sve distance.' },
  { year: '2027. Četvrti galop', text: 'Novi sajt, online prijave i još bolja staza. Datum uskoro.', current: true },
];

export const values = [
  { icon: 'users-group', title: 'Zajednica', text: 'Trka je povod da se sretnemo, družimo i navijamo jedni za druge.' },
  { icon: 'heartbeat', title: 'Zdravlje', text: 'Staza za svaki nivo spreme, od prve petice do polumaratona.' },
  { icon: 'trees', title: 'Priroda', text: 'Letnje jutro, polja i ravnica Banata. Trčimo tamo gde je lepo.' },
];

// Izmišljena imena, samo kao primer.
export const team = [
  { initials: 'MJ', name: 'Marko Jovanović', role: 'Direktor trke', color: '#2F4F2B', fg: '#fff' },
  { initials: 'AN', name: 'Ana Nikolić', role: 'Prijave i rezultati', color: '#B8322A', fg: '#fff' },
  { initials: 'SĐ', name: 'Stefan Đorđević', role: 'Staza i bezbednost', color: '#243C7A', fg: '#fff' },
  { initials: 'MI', name: 'Milica Ilić', role: 'Volonteri i partneri', color: '#F2A413', fg: '#111' },
];

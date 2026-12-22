// Tekstovi za podstranice. Sve je privremeno (fiktivno) dok ne dobijemo prave podatke.

export const raceDetails: Record<string, { intro: string; who: string; start: string; terrain: string; age: string }> = {
  '5km': {
    intro: 'Lagana staza kroz selo i polja, idealna za prvu trku, porodice i rekreativce. Možeš da trčiš, hodaš ili kombinuješ.',
    who: 'Za sve koji žele da se druže i uživaju, bez pritiska na vreme.',
    start: 'Uskoro',
    terrain: 'Ravna staza, asfalt i makadam',
    age: 'Od 12 godina',
  },
  '10km': {
    intro: 'Dva kruga kroz Omoljicu sa kratkim usponima i dugim ravnim delovima. Prava trka za one koji već trče redovno.',
    who: 'Za iskusnije rekreativce koji žele da provere formu.',
    start: 'Uskoro',
    terrain: 'Uglavnom ravno, asfalt i makadam',
    age: 'Od 16 godina',
  },
  '21km': {
    intro: 'Glavna trka Letnjeg galopa. Četiri kruga staze, tačke osveženja na svakih nekoliko kilometara i merenje čipom.',
    who: 'Za trkače sa iskustvom i pripremama za dugu distancu.',
    start: 'Uskoro',
    terrain: 'Ravno sa blagim usponima, asfalt i makadam',
    age: 'Od 18 godina',
  },
  deca: {
    intro: 'Kratka, bezbedna staza za najmlađe učesnike, uz pratnju roditelja. Svako dete dobija medalju.',
    who: 'Za decu predškolskog i školskog uzrasta.',
    start: 'Uskoro',
    terrain: 'Ravna staza u centru, bez saobraćaja',
    age: 'Do 12 godina',
  },
};

export const awardsList = [
  { icon: 'trophy', title: 'Prva tri mesta', text: 'Pehari i nagrade za prva tri trkača i trkačice na svakoj distanci.' },
  { icon: 'users-group', title: 'Po kategorijama', text: 'Posebne nagrade u svakoj starosnoj kategoriji, posebno za muškarce i žene.' },
  { icon: 'medal', title: 'Medalja za sve', text: 'Svako ko stigne do cilja dobija jedinstvenu medalju u obliku potkovice.' },
  { icon: 'mood-kid', title: 'Najmlađi i najstariji', text: 'Posebno priznanje za najmlađeg i najstarijeg učesnika trke.' },
];

export const faq = [
  { q: 'Kako se prijavljujem za trku?', a: 'Kada admin otvori prijave, na sajtu se uključuje dugme „Prijavi se“. Popuniš ime, prezime, distancu, godine i pol.' },
  { q: 'Kako se plaća kotizacija?', a: 'Posle prijave dobijaš uputstvo za uplatu. Kada uplatu potvrdimo, tvoj status postaje „Spreman“.' },
  { q: 'Mogu li da promenim distancu?', a: 'Da, do kraja perioda prijava. Javi nam se preko kontakta.' },
  { q: 'Gde se preuzima startni broj?', a: 'Na dan trke, na startu. Informacije o vremenu preuzimanja objavljujemo uz datum trke.' },
  { q: 'Mogu li deca da učestvuju?', a: 'Da, postoji dečija trka. Za maloletne učesnike potrebna je saglasnost roditelja.' },
];

// Za trke koje admin doda a nemaju svoj opis iznad.
export const defaultDetail = {
  intro: 'Prijavi se i trči sa nama kroz Omoljicu. Svi detalji biće objavljeni uskoro.',
  who: 'Za sve koji žele da trče, druže se i uživaju u letnjem jutru.',
  start: 'Uskoro',
  terrain: 'Asfalt i makadam',
  age: 'Prema kategorijama',
};

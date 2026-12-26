/** Dok se obrazac šalje, dugme je zaključano, da dvostruki klik ne pošalje dva puta. */
export function once(form: HTMLFormElement) {
  const btn = form.querySelector<HTMLButtonElement>('button[type=submit]');
  if (!btn) return;
  let sent = false;
  form.addEventListener('submit', (e) => {
    if (sent) return e.preventDefault();
    sent = true;
    btn.setAttribute('aria-disabled', 'true');
  });
  window.addEventListener('pageshow', () => {
    sent = false;
    btn.removeAttribute('aria-disabled');
  });
}

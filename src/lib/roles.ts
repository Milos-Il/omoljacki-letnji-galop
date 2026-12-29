// Uloge korisnika panela. Prava proverava middleware na svakom zahtevu; meni samo ne prikazuje ono što ionako nije dozvoljeno.
export type Role = 'admin' | 'foto';

export const ROLES: Record<Role, { label: string; text: string; icon: string }> = {
  admin: { label: 'Administrator', text: 'Može sve: prijave, trke, rezultati, sadržaj, galerija, poruke i korisnici.', icon: 'shield-check' },
  foto: { label: 'Fotograf', text: 'Vidi samo Galeriju i radi sa njom: albumi, otpremanje, izmena i brisanje fotografija.', icon: 'camera' },
};
export const isRole = (v: string): v is Role => v === 'admin' || v === 'foto';

/** Početna strana panela za ulogu. */
export const homeOf = (role: Role) => (role === 'foto' ? '/dashboard/galerija' : '/dashboard');

// Fotograf (pretraga mu vraća samo Galeriju, vidi searchindex.ts): dozvoljene su samo navedene rute, sve ostalo (i sve što se kasnije doda) je zatvoreno.
const FOTO = new Set(['/dashboard/galerija', '/api/admin/album', '/api/admin/foto', '/api/admin/logout', '/api/admin/pretraga']);
export const canOpen = (role: Role, route: string) => role === 'admin' || (role === 'foto' && FOTO.has(route));

/** Najmanja dužina nove lozinke. Postojeće kraće lozinke rade dok se ne promene. */
export const MIN_PASSWORD = 8;

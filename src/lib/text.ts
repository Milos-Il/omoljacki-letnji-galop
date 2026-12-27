/** Ćirilica u latinicu (malo slovo -> latinica). */
export const CYR: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'đ', е: 'e', ж: 'ž', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o',
  п: 'p', р: 'r', с: 's', т: 't', ћ: 'ć', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'č', џ: 'dž', ш: 'š',
};

/** Oblik za poređenje i pretragu: „Ђорђевић“, „Đorđević“, „Djordjevic“ i „Dordevic“ daju isto. */
export function norm(s: string): string {
  return [...s.toLowerCase()].map((c) => CYR[c] ?? c).join('').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/dj/g, 'd').replace(/\s+/g, ' ').trim();
}

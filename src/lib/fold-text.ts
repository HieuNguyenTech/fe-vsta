/** Without letter case and Vietnamese accents, as the backend searches: `Lúa` becomes `lua`. */
export function foldText(text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/đ/g, 'd');
}

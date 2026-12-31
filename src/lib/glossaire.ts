export interface Entree {
  terme: string;
  /** Forme développée, sigle anglais… en Markdown réduit (*italique*). */
  precision: string;
  definition: string;
  chapitres: number[];
}

/** Minuscules sans accents : « Défaillance » et « defaillance » se trouvent l'une l'autre. */
export const simplifier = (texte: string): string =>
  texte
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/’/g, "'")
    .toLowerCase()
    .trim();

/** Ancre stable d'une entrée. Deux entrées de même nom (DORA) reçoivent des ancres différentes. */
export function ancres(entrees: Pick<Entree, 'terme'>[]): string[] {
  const vues = new Map<string, number>();
  return entrees.map(({ terme }) => {
    const base = simplifier(terme).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const n = (vues.get(base) ?? 0) + 1;
    vues.set(base, n);
    return n === 1 ? base : `${base}-${n}`;
  });
}

const PROTEGER: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };

/** *italique* et `code` en HTML ; le reste est échappé. */
export const enHtml = (texte: string): string =>
  texte
    .replace(/[&<>]/g, (c) => PROTEGER[c])
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');

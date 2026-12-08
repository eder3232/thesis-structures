import { formatNumber } from "../model/geometry";
import { ILoadCategory } from "../model/types";

/** Combinación de carga: un factor por categoría (las que faltan valen 0). */
export interface ILoadCombination {
  id: string;
  name: string;
  factors: Record<string, number>;
}

/** Abreviatura de cada categoría para describir la combinación (D, L, S…). */
export function categoryShort(category: ILoadCategory) {
  const m = category.label.match(/\(([^)]+)\)/);
  return m ? m[1] : category.label.slice(0, 1).toUpperCase();
}

/** "1.25D + 1.25L − 1S" a partir de los factores. */
export function describeCombination(combo: ILoadCombination, categories: ILoadCategory[]) {
  const parts: string[] = [];
  for (const c of categories) {
    const f = combo.factors[c.id] ?? 0;
    if (f === 0) continue;
    const abs = Math.abs(f);
    const term = `${abs === 1 ? "" : formatNumber(abs, 3)}${categoryShort(c)}`;
    if (parts.length === 0) parts.push(f < 0 ? `−${term}` : term);
    else parts.push(f < 0 ? `− ${term}` : `+ ${term}`);
  }
  return parts.length ? parts.join(" ") : "sin cargas";
}

export function isValidCombination(combo: ILoadCombination) {
  return combo.name.trim().length > 0 && Object.values(combo.factors).every((f) => Number.isFinite(f));
}

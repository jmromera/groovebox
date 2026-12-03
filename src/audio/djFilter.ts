/**
 * Mapeo del knob de filtro DJ a frecuencias. Módulo puro.
 * v ∈ [-1, 1]: -1 = paso bajo cerrado, 0 = sin filtro, +1 = paso alto abierto al máximo.
 */

export const FILTER_OPEN_LP = 20000;
export const FILTER_OPEN_HP = 20;
const LP_MIN = 150;
const HP_MAX = 6000;
const DEADZONE = 0.04;

export interface FilterFreqs {
  lp: number;
  hp: number;
}

/** Interpolación exponencial (perceptualmente lineal en frecuencia). */
function expLerp(a: number, b: number, t: number): number {
  return a * Math.pow(b / a, t);
}

export function djFilterFreqs(v: number): FilterFreqs {
  const x = Math.max(-1, Math.min(1, v));
  if (Math.abs(x) < DEADZONE) return { lp: FILTER_OPEN_LP, hp: FILTER_OPEN_HP };
  const t = (Math.abs(x) - DEADZONE) / (1 - DEADZONE);
  if (x < 0) return { lp: expLerp(FILTER_OPEN_LP, LP_MIN, t), hp: FILTER_OPEN_HP };
  return { lp: FILTER_OPEN_LP, hp: expLerp(FILTER_OPEN_HP, HP_MAX, t) };
}

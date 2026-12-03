/**
 * Cálculo de pasos (semicorcheas) a partir de los ticks del transporte.
 * Módulo puro: no importa Tone (ADR 0001).
 */

export const STEPS_PER_BAR = 16;
export const BARS_PER_CYCLE = 4;
export const STEPS_PER_CYCLE = STEPS_PER_BAR * BARS_PER_CYCLE;

export interface StepPos {
  /** Paso global desde el inicio del transporte. */
  step: number;
  /** Compás global. */
  bar: number;
  /** Paso dentro del compás (0–15). */
  stepInBar: number;
  /** Índice del acorde en la progresión (0–3). */
  chordIdx: number;
  /** Paso dentro del ciclo de 4 compases (0–63). */
  cycleStep: number;
}

/** Ticks por semicorchea. */
export function ticksPerStep(ppq: number): number {
  return ppq / 4;
}

/** Paso continuo (con decimales); útil para cuantizar eventos en directo. */
export function floatStepFromTicks(ticks: number, ppq: number): number {
  return ticks / ticksPerStep(ppq);
}

/**
 * Paso entero. Se redondea (no se trunca) porque los ticks llegan con error
 * de coma flotante (p. ej. 191.9999 en vez de 192).
 */
export function stepFromTicks(ticks: number, ppq: number): number {
  return Math.round(floatStepFromTicks(ticks, ppq));
}

/** Módulo matemático (siempre no negativo). */
export function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

export function stepPosition(step: number): StepPos {
  const bar = Math.floor(step / STEPS_PER_BAR);
  return {
    step,
    bar,
    stepInBar: mod(step, STEPS_PER_BAR),
    chordIdx: mod(bar, BARS_PER_CYCLE),
    cycleStep: mod(step, STEPS_PER_CYCLE),
  };
}

/**
 * Primer paso de compás en o después de un paso continuo.
 * Con tolerancia: 15.9999 o 16.0001 cuentan como el compás 16.
 */
export function nextBarStart(floatStep: number, eps = 1e-3): number {
  return Math.ceil(floatStep / STEPS_PER_BAR - eps / STEPS_PER_BAR) * STEPS_PER_BAR + 0; // +0 evita -0
}

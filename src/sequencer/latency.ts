/**
 * Compensación de la latencia de salida al grabar. Módulo puro.
 *
 * Quien toca sigue lo que oye, y lo que oye sale por los altavoces con retraso respecto
 * al reloj de audio. Para saber en qué paso quería tocar, se resta ese retraso.
 */

/** Por encima de esto el dato del navegador no es creíble. */
export const MAX_LATENCY_S = 0.5;

const valid = (v: number | undefined): number => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0);

/** Latencia total de salida (s) a partir de `outputLatency` y `baseLatency` del AudioContext. */
export function outputLatencySeconds(outputLatency?: number, baseLatency?: number): number {
  return Math.min(MAX_LATENCY_S, valid(outputLatency) + valid(baseLatency));
}

/** Paso continuo que estaba sonando cuando se tocó en `floatStep`. */
export function compensateStep(floatStep: number, latencySeconds: number, stepSeconds: number): number {
  if (!(stepSeconds > 0)) return floatStep;
  return floatStep - latencySeconds / stepSeconds;
}

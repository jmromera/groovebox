/**
 * Estado de una fila con cambios cuantizados al compás (ADR 0003). Módulo puro.
 * Una variación activa por fila; los cambios quedan pendientes hasta el siguiente compás.
 */

export type Pending = number | "stop" | null;

export interface RowState {
  /** Variación sonando, o null si la fila está parada. */
  active: number | null;
  /** Cambio que entrará al inicio del siguiente compás. */
  pending: Pending;
}

export const EMPTY_ROW: RowState = { active: null, pending: null };

/**
 * Pulsación de un pad.
 * - Con el transporte parado, el cambio se aplica al momento (decisión D1).
 * - Con el transporte en marcha queda pendiente; pulsar el pad activo programa "stop";
 *   repetir la misma pulsación pendiente la cancela.
 */
export function pressPad(state: RowState, pad: number, running: boolean): RowState {
  if (!running) {
    return { active: state.active === pad ? null : pad, pending: null };
  }
  const target: Pending = state.active === pad ? "stop" : pad;
  if (state.pending === target) return { ...state, pending: null };
  return { ...state, pending: target };
}

/** Aplica el cambio pendiente. El reloj lo llama solo en el primer paso de cada compás. */
export function applyPending(state: RowState): RowState {
  if (state.pending === null) return state;
  return { active: state.pending === "stop" ? null : state.pending, pending: null };
}

/** Aplica el pendiente solo si el paso es inicio de compás. */
export function onStep(state: RowState, stepInBar: number): RowState {
  return stepInBar === 0 ? applyPending(state) : state;
}

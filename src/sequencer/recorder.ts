/**
 * Grabador de loop con overdub (2 compases, cuantizado a semicorcheas). Módulo puro.
 *
 * - `arm()` fija una ventana de grabación que empieza en el siguiente compás.
 *   La primera grabación fija el `anchor` (paso global del índice 0 del loop).
 * - `capture()` guarda un evento en el índice `(paso redondeado - anchor) mod length`.
 *   Usa la ventana, no el estado, porque el reloj se ejecuta por adelantado (lookahead)
 *   y el estado cambia antes de que el compás suene de verdad.
 * - `step()` devuelve lo que hay que reproducir en cada paso global.
 * - Un evento redondeado hacia delante (tocado justo antes de un paso que aún no ha
 *   sonado) no se reproduce en la misma vuelta: así no suena dos veces (flam).
 */

import { mod, nextBarStart } from "./steps";

export const LOOP_STEPS = 32;

export type RecStatus = "idle" | "armed" | "recording";

export interface RecordedEvent<E> {
  event: E;
  /** Paso global (redondeado) en el que se tocó. */
  recordedAt: number;
  /** Duración en pasos (mínimo 1). */
  dur: number;
  /** Primer paso global en el que puede reproducirse. */
  firstPlayStep: number;
}

/** Loop exportado: índice dentro del loop, evento y duración. */
export interface LoopSnapshot<E> {
  anchor: number;
  events: { idx: number; event: E; dur: number }[];
}

interface Window {
  start: number;
  end: number;
}

export class LoopRecorder<E> {
  private slots: RecordedEvent<E>[][];
  private window: Window | null = null;
  private _anchor: number | null = null;
  private _status: RecStatus = "idle";

  constructor(
    private readonly keyOf: (event: E) => string,
    readonly length = LOOP_STEPS,
  ) {
    this.slots = Array.from({ length }, () => []);
  }

  get status(): RecStatus {
    return this._status;
  }

  get anchor(): number | null {
    return this._anchor;
  }

  get hasLoop(): boolean {
    return this.slots.some((s) => s.length > 0);
  }

  get eventCount(): number {
    return this.slots.reduce((n, s) => n + s.length, 0);
  }

  /** Arma la grabación para el siguiente compás. Devuelve el paso de inicio. */
  arm(floatStepNow: number): number {
    const start = nextBarStart(floatStepNow);
    this.window = { start, end: start + this.length };
    if (this._anchor === null) this._anchor = start;
    this._status = "armed";
    return start;
  }

  /** Cancela una grabación armada o en curso (lo ya capturado se conserva). */
  cancel(): void {
    this.window = null;
    this._status = "idle";
  }

  /**
   * Avanza al paso global `step` (llamado por el reloj, en orden).
   * Devuelve los eventos a reproducir en ese paso.
   */
  step(step: number): RecordedEvent<E>[] {
    if (this.window) {
      if (this._status === "armed" && step >= this.window.start) this._status = "recording";
      if (this._status === "recording" && step >= this.window.end) this._status = "idle";
    }
    if (this._anchor === null) return [];
    const idx = mod(step - this._anchor, this.length);
    return this.slots[idx]!.filter((e) => step >= e.firstPlayStep);
  }

  /**
   * Captura un evento tocado en directo en el paso continuo `floatStep`.
   * Devuelve el evento grabado (para fijar luego su duración) o null si no se grabó.
   */
  capture(floatStep: number, event: E): RecordedEvent<E> | null {
    if (!this.window || this._anchor === null) return null;
    const s = Math.round(floatStep);
    // Se admite el paso `end`: una nota adelantada al compás siguiente cae en el índice 0.
    if (s < this.window.start || s > this.window.end) return null;
    const slot = this.slots[mod(s - this._anchor, this.length)]!;
    const key = this.keyOf(event);
    if (slot.some((e) => this.keyOf(e.event) === key)) return null;
    const rec: RecordedEvent<E> = { event, recordedAt: s, dur: 1, firstPlayStep: s + this.length };
    slot.push(rec);
    return rec;
  }

  /** Fija la duración de un evento grabado al soltar la nota. */
  release(rec: RecordedEvent<E>, floatStep: number): void {
    rec.dur = Math.max(1, Math.min(this.length, Math.round(floatStep) - rec.recordedAt));
  }

  /** Borra el loop. Si no se está grabando, la próxima grabación fijará un anchor nuevo. */
  clear(): void {
    this.slots = Array.from({ length: this.length }, () => []);
    if (this._status === "idle") this._anchor = null;
  }

  /** Exporta el loop grabado, o null si está vacío. */
  snapshot(): LoopSnapshot<E> | null {
    if (this._anchor === null || !this.hasLoop) return null;
    const events = this.slots.flatMap((slot, idx) => slot.map((e) => ({ idx, event: e.event, dur: e.dur })));
    return { anchor: this._anchor, events };
  }

  /** Sustituye el loop por uno exportado. Los índices fuera de rango se descartan. */
  restore(snap: LoopSnapshot<E>): void {
    this.cancel();
    this.slots = Array.from({ length: this.length }, () => []);
    this._anchor = snap.anchor;
    for (const { idx, event, dur } of snap.events) {
      const slot = this.slots[idx];
      if (!slot || slot.some((e) => this.keyOf(e.event) === this.keyOf(event))) continue;
      slot.push({
        event,
        recordedAt: -Infinity,
        dur: Math.max(1, Math.min(this.length, Math.round(dur))),
        firstPlayStep: -Infinity,
      });
    }
    if (!this.hasLoop) this._anchor = null;
  }

  /**
   * El transporte se ha parado y vuelve al paso 0 (decisión D3: el loop se conserva).
   * El anchor se mantiene: como el ciclo de acordes (64) es múltiplo del loop (32),
   * la alineación con la progresión no cambia.
   */
  onTransportStop(): void {
    this.cancel();
    for (const slot of this.slots) for (const e of slot) e.firstPlayStep = -Infinity;
  }
}

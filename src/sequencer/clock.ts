import * as Tone from "tone";
import { floatStepFromTicks, stepFromTicks, stepPosition, type StepPos } from "./steps";
import { BPM_DEFAULT, clampBpm } from "./tapTempo";

export type StepListener = (pos: StepPos, time: number) => void;

/**
 * Reloj de semicorcheas sobre el Transport de Tone.
 * El paso se deriva siempre de los ticks del transporte (ADR 0003), nunca de un contador.
 */
export class Clock {
  private readonly transport = Tone.getTransport();
  private readonly listeners: StepListener[] = [];
  private readonly stopListeners: (() => void)[] = [];

  constructor() {
    this.transport.bpm.value = BPM_DEFAULT;
    this.transport.scheduleRepeat((time) => this.tick(time), "16n", 0);
  }

  private tick(time: number): void {
    const step = stepFromTicks(this.transport.getTicksAtTime(time), this.transport.PPQ);
    const pos = stepPosition(step);
    for (const l of this.listeners) l(pos, time);
  }

  /** Se llama en cada semicorchea con el tiempo de audio programado. */
  onStep(listener: StepListener): void {
    this.listeners.push(listener);
  }

  onStop(listener: () => void): void {
    this.stopListeners.push(listener);
  }

  /**
   * Estado propio: `transport.state` sigue en "stopped" unos ms después de `start()`,
   * porque el arranque se programa por delante del reloj.
   */
  private _running = false;

  get running(): boolean {
    return this._running;
  }

  start(): void {
    if (this._running) return;
    this._running = true;
    this.transport.start("+0.05");
  }

  /** Para y rebobina a 0. */
  stop(): void {
    if (!this._running) return;
    this._running = false;
    this.transport.stop();
    Tone.getDraw().cancel(0);
    for (const l of this.stopListeners) l();
  }

  get bpm(): number {
    return Math.round(this.transport.bpm.value);
  }

  setBpm(bpm: number): number {
    const v = clampBpm(bpm);
    this.transport.bpm.value = v;
    return v;
  }

  /** Duración de una semicorchea en segundos. */
  get stepSeconds(): number {
    return 60 / this.transport.bpm.value / 4;
  }

  /** Paso continuo en este instante (para cuantizar lo tocado en directo). */
  floatStepNow(): number {
    return floatStepFromTicks(this.transport.getTicksAtTime(Tone.immediate()), this.transport.PPQ);
  }
}

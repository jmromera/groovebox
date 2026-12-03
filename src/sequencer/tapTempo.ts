/** Tap tempo. Módulo puro: recibe marcas de tiempo en ms. */

export const BPM_MIN = 60;
export const BPM_MAX = 180;
export const BPM_DEFAULT = 100;

export function clampBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return BPM_DEFAULT;
  return Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round(bpm)));
}

export class TapTempo {
  private taps: number[] = [];

  constructor(
    private readonly resetAfterMs = 2000,
    private readonly maxTaps = 5,
    /** Ajuste del resultado al rango (por defecto, el de la mesa). */
    private readonly clamp: (bpm: number) => number = clampBpm,
  ) {}

  /** Registra un toque. Devuelve el BPM estimado o null si aún no hay dos toques. */
  tap(nowMs: number): number | null {
    const last = this.taps[this.taps.length - 1];
    if (last !== undefined && nowMs - last > this.resetAfterMs) this.taps = [];
    this.taps.push(nowMs);
    if (this.taps.length > this.maxTaps) this.taps.shift();
    if (this.taps.length < 2) return null;
    const first = this.taps[0]!;
    const avgMs = (nowMs - first) / (this.taps.length - 1);
    return this.clamp(60000 / avgMs);
  }

  reset(): void {
    this.taps = [];
  }
}

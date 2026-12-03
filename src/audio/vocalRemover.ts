/**
 * Quitar voz por cancelación del centro conservando los graves (D13), con nodos nativos
 * sobre el contexto compartido (ADR 0005).
 *
 *   medio = (L+R)/2   lado = (L−R)/2
 *   centro = (1−a)·medio + a·pasoBajo(medio)
 *   L' = centro + lado    R' = centro − lado
 *
 * Con a = 0 sale la señal original exacta. Con a = 1 lo que es igual en los dos canales
 * desaparece salvo los graves; lo que solo está en un canal queda a la mitad (−6 dB).
 * El lado no pasa por ningún filtro, así que la cancelación no depende de su fase.
 */
export const VOCAL_KEEP_HZ = 150;

export class VocalRemover {
  readonly input: AudioNode;
  readonly output: AudioNode;
  private readonly dry: GainNode;
  private readonly wet: GainNode;
  private amount = 0;

  constructor(private readonly ctx: AudioContext) {
    const split = ctx.createChannelSplitter(2);
    const merge = ctx.createChannelMerger(2);
    const gain = (v: number) => new GainNode(ctx, { gain: v, channelCount: 1, channelCountMode: "explicit" });

    const mid = gain(1);
    const side = gain(1);
    const center = gain(1);
    const sideNeg = gain(-1);
    this.dry = gain(1);
    this.wet = gain(0);
    // Paso bajo de 24 dB/oct (dos de 12).
    const lp1 = new BiquadFilterNode(ctx, { type: "lowpass", frequency: VOCAL_KEEP_HZ, Q: Math.SQRT1_2 });
    const lp2 = new BiquadFilterNode(ctx, { type: "lowpass", frequency: VOCAL_KEEP_HZ, Q: Math.SQRT1_2 });

    const lMid = gain(0.5);
    const rMid = gain(0.5);
    const lSide = gain(0.5);
    const rSide = gain(-0.5);
    split.connect(lMid, 0).connect(mid);
    split.connect(rMid, 1).connect(mid);
    split.connect(lSide, 0).connect(side);
    split.connect(rSide, 1).connect(side);

    mid.connect(this.dry).connect(center);
    mid.connect(lp1).connect(lp2).connect(this.wet).connect(center);

    center.connect(merge, 0, 0);
    center.connect(merge, 0, 1);
    side.connect(merge, 0, 0);
    side.connect(sideNeg).connect(merge, 0, 1);

    this.input = split;
    this.output = merge;
  }

  /** 0…1 */
  set(amount: number): void {
    this.amount = Math.max(0, Math.min(1, amount));
    const t = this.ctx.currentTime;
    this.dry.gain.setTargetAtTime(1 - this.amount, t, 0.02);
    this.wet.gain.setTargetAtTime(this.amount, t, 0.02);
  }

  get value(): number {
    return this.amount;
  }
}

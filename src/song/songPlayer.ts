import SignalsmithStretch, { type SignalsmithStretchNode, type StretchSchedule } from "signalsmith-stretch";
import * as Tone from "tone";
import type { Channel } from "../audio/masterBus";
import { DjFilter } from "../audio/djFilterNode";
import { VocalRemover } from "../audio/vocalRemover";
import type { LoopRange } from "./songTime";

/** Margen al programar: el nodo compensa su latencia si se le avisa con antelación. */
const MIN_LEAD_S = 0.05;
/** Cada cuánto informa el worklet de la posición. */
const UPDATE_S = 0.05;

/**
 * Reproductor de la canción (ADR 0005): stretch → quitar voz → filtro de la canción → canal.
 * No sabe nada de BPM ni de la mesa: solo reproduce, a una velocidad y un tono.
 */
export class SongPlayer {
  readonly duration: number;
  private rate = 1;
  private semitones = 0;
  private loop: LoopRange | null = null;
  private _playing = false;
  /** Posición al pausar o al buscar con la canción parada. */
  private pausedAt = 0;
  /** Arranque programado todavía no oído: los cambios no deben borrarlo. */
  private pending: { output: number; input: number } | null = null;
  private endListener: (() => void) | null = null;

  private constructor(
    private readonly ctx: AudioContext,
    private readonly stretch: SignalsmithStretchNode,
    private readonly lead: number,
    private readonly remover: VocalRemover,
    private readonly filter: DjFilter,
    buffer: AudioBuffer,
  ) {
    this.duration = buffer.duration;
    stretch.setUpdateInterval(UPDATE_S, (t) => this.onTime(t));
  }

  /** Crea el reproductor y carga la canción. Los canales mono se duplican. */
  static async create(ctx: AudioContext, channel: Channel, buffer: AudioBuffer): Promise<SongPlayer> {
    const stretch = await SignalsmithStretch(ctx, { numberOfOutputs: 1, outputChannelCount: [2] });
    const lead = Math.max(MIN_LEAD_S, (await stretch.latency()) || 0);
    const left = buffer.getChannelData(0);
    const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left;
    await stretch.addBuffers([left, right]);

    const remover = new VocalRemover(ctx);
    const filter = new DjFilter();
    stretch.connect(remover.input);
    Tone.connect(remover.output, filter.input);
    filter.output.connect(channel.input);
    return new SongPlayer(ctx, stretch, lead, remover, filter, buffer);
  }

  /** Suelta el nodo: al cargar otra canción. */
  dispose(): void {
    this.stretch.stop();
    this.stretch.setUpdateInterval(1);
    this.stretch.disconnect();
    void this.stretch.dropBuffers();
    this.filter.output.disconnect();
  }

  get playing(): boolean {
    return this._playing;
  }

  /** Antelación mínima con la que programar algo para que suene exacto. */
  get latency(): number {
    return this.lead;
  }

  /** Posición actual en segundos de la canción. */
  get position(): number {
    if (!this._playing) return this.pausedAt;
    if (this.pending && this.ctx.currentTime < this.pending.output) return this.pending.input;
    let t = this.stretch.inputTime;
    // El worklet da la vuelta al bucle al procesar; el aviso puede pasarse unos ms de B.
    if (this.loop && t > this.loop.end) t -= this.loop.end - this.loop.start;
    return Math.max(0, Math.min(this.duration, t));
  }

  /** Se llama una vez al llegar al final (sin bucle). */
  onEnd(listener: () => void): void {
    this.endListener = listener;
  }

  /** Reproduce desde `from` (por defecto, donde estaba) en el instante `at` del reloj de audio. */
  play(at = this.ctx.currentTime + this.lead, from = this.position): void {
    const input = Math.max(0, Math.min(from, this.duration));
    this._playing = true;
    this.pending = { output: at, input };
    this.stretch.schedule({ ...this.state(), active: true, input, output: at });
  }

  pause(): void {
    if (!this._playing) return;
    this.pausedAt = this.position;
    this._playing = false;
    this.pending = null;
    this.stretch.schedule({ active: false, output: this.ctx.currentTime });
  }

  seek(pos: number): void {
    const p = Math.max(0, Math.min(pos, this.duration));
    if (this._playing) this.play(undefined, p);
    else this.pausedAt = p;
  }

  /** Cambia la velocidad. Devuelve el instante de audio en que se oye el cambio. */
  setRate(rate: number, at?: number): number {
    this.rate = rate;
    return this.update(at);
  }

  setSemitones(semitones: number): void {
    this.semitones = semitones;
    this.update();
  }

  setLoop(loop: LoopRange | null): void {
    this.loop = loop;
    this.update();
  }

  setVocalRemoval(amount: number): void {
    this.remover.set(amount);
  }

  setFilter(v: number): void {
    this.filter.set(v);
  }

  /**
   * Primer instante en que se puede programar un cambio sin pisar un arranque pendiente:
   * `schedule()` borra lo programado después.
   */
  nextChangeTime(at?: number): number {
    const soonest = this.ctx.currentTime + this.lead;
    return Math.max(at ?? soonest, soonest, this.pending?.output ?? 0);
  }

  private state(): StretchSchedule {
    const [loopStart, loopEnd] = this.loop ? [this.loop.start, this.loop.end] : [0, 0];
    return { rate: this.rate, semitones: this.semitones, loopStart, loopEnd };
  }

  /** Reenvía el estado completo. Si el arranque aún no ha sonado, lo repite con él. */
  private update(at?: number): number {
    const output = this.nextChangeTime(at);
    if (!this._playing) return output;
    const change: StretchSchedule = { ...this.state(), active: true, output };
    if (this.pending && output <= this.pending.output) change.input = this.pending.input;
    this.stretch.schedule(change);
    return output;
  }

  private onTime(t: number): void {
    if (this.pending && this.ctx.currentTime >= this.pending.output + this.lead) this.pending = null;
    if (!this._playing || this.pending || this.loop) return;
    if (t >= this.duration - UPDATE_S) {
      this.pause();
      this.pausedAt = this.duration;
      this.endListener?.();
    }
  }
}

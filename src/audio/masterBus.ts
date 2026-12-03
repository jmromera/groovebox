import * as Tone from "tone";
import { djFilterFreqs } from "./djFilter";

/**
 * Bus maestro común (ADR 0002). Toda fuente de audio entra por un Channel.
 * Cadena: canales → suma → paso alto → paso bajo → reverb → limiter → volumen maestro → salida.
 */

export type ChannelId = "drums" | "bass" | "chords" | "melody" | "keys" | "perc" | "song";

export interface ChannelOptions {
  /** Efecto insertado en el canal antes del volumen (p. ej. el eco del teclado). */
  insert?: Tone.ToneAudioNode;
  volumeDb?: number;
}

export class Channel {
  /** Conecta aquí las fuentes del canal. */
  readonly input = new Tone.Gain(1);
  readonly volume: Tone.Volume;
  /**
   * Mute independiente del volumen: `Tone.Volume.mute` pone el volumen a -∞, y mover
   * el knob después lo desmutearía sin que el botón lo refleje.
   */
  private readonly muteGain = new Tone.Gain(1);
  private _muted = false;
  /** Volumen objetivo: el parámetro de audio tarda unos ms en llegar (rampa). */
  private _db: number;

  constructor(
    readonly id: ChannelId,
    destination: Tone.InputNode,
    opts: ChannelOptions = {},
  ) {
    this._db = opts.volumeDb ?? 0;
    this.volume = new Tone.Volume(this._db);
    if (opts.insert) this.input.chain(opts.insert, this.volume);
    else this.input.connect(this.volume);
    this.volume.chain(this.muteGain, destination as Tone.ToneAudioNode);
  }

  setVolume(db: number): void {
    this._db = db;
    this.volume.volume.rampTo(db, 0.05);
  }

  /** Volumen en dB (-Infinity = silencio). */
  get volumeDb(): number {
    return this._db;
  }

  setMute(muted: boolean): void {
    this._muted = muted;
    this.muteGain.gain.rampTo(muted ? 0 : 1, 0.02);
  }

  get muted(): boolean {
    return this._muted;
  }
}

export class MasterBus {
  private readonly sum = new Tone.Gain(1);
  private readonly hp = new Tone.Filter({ type: "highpass", frequency: 20, rolloff: -24, Q: 1 });
  private readonly lp = new Tone.Filter({ type: "lowpass", frequency: 20000, rolloff: -24, Q: 1 });
  private readonly reverb = new Tone.Reverb({ decay: 2.6, preDelay: 0.02, wet: 0.18 });
  private readonly limiter = new Tone.Limiter(-1);
  private readonly master = new Tone.Volume(0);
  private masterDb = 0;
  private readonly channels = new Map<ChannelId, Channel>();

  /** Se resuelve cuando la reverb ha generado su respuesta al impulso. */
  readonly ready: Promise<void>;

  constructor() {
    this.sum.chain(this.hp, this.lp, this.reverb, this.limiter, this.master, Tone.getDestination());
    this.ready = this.reverb.ready;
  }

  createChannel(id: ChannelId, opts?: ChannelOptions): Channel {
    if (this.channels.has(id)) throw new Error(`El canal "${id}" ya existe`);
    const ch = new Channel(id, this.sum, opts);
    this.channels.set(id, ch);
    return ch;
  }

  channel(id: ChannelId): Channel | undefined {
    return this.channels.get(id);
  }

  /** Knob DJ: -1 paso bajo, 0 sin filtro, +1 paso alto. */
  setFilter(v: number): void {
    const { lp, hp } = djFilterFreqs(v);
    const q = Math.abs(v) < 0.04 ? 1 : 1 + 5 * Math.abs(v);
    this.lp.frequency.rampTo(lp, 0.05);
    this.hp.frequency.rampTo(hp, 0.05);
    this.lp.Q.rampTo(v < 0 ? q : 1, 0.05);
    this.hp.Q.rampTo(v > 0 ? q : 1, 0.05);
  }

  /** Volumen general en dB (-Infinity = silencio). */
  setMasterVolume(db: number): void {
    this.masterDb = db;
    this.master.volume.rampTo(db, 0.05);
  }

  get masterVolume(): number {
    return this.masterDb;
  }

  /** Cantidad de reverb, 0–1. */
  setReverb(wet: number): void {
    this.reverb.wet.rampTo(Math.max(0, Math.min(1, wet)), 0.05);
  }
}

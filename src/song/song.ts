import { guess } from "web-audio-beat-detector";
import type { Channel } from "../audio/masterBus";
import { Emitter } from "../emitter";
import type { Clock } from "../sequencer/clock";
import { TapTempo } from "../sequencer/tapTempo";
import { SongPlayer } from "./songPlayer";
import {
  barStartAtOrBefore,
  BEATS_PER_BAR,
  beatSeconds,
  clampSongBpm,
  doubleBpm,
  halveBpm,
  isEffectivelyMono,
  MAX_SONG_S,
  nearestBarStart,
  normalizeFirstBeat,
  normalizeLoop,
  outputToSongSeconds,
  snapToBeat,
  syncedBpm,
  type LoopRange,
} from "./songTime";

export type SongStatus = "empty" | "loading" | "ready";

export interface SongState {
  status: SongStatus;
  name: string;
  /** Error o aviso para mostrar; null si no hay. */
  message: string | null;
  duration: number;
  playing: boolean;
  /** 0,5–1,5 */
  rate: number;
  semitones: number;
  /** -1…1 */
  filter: number;
  /** 0…1 */
  vocal: number;
  /** Mono o con los dos canales iguales: Quitar voz no tiene efecto (D20). */
  mono: boolean;
  bpm: number;
  /** El BPM viene del detector y nadie lo ha corregido. */
  bpmEstimated: boolean;
  /** Posición del primer tiempo, en segundos de la canción. */
  firstBeat: number;
  a: number | null;
  b: number | null;
  loopOn: boolean;
  synced: boolean;
  /** BPM de la mesa con Sync (o el que tendría). */
  syncBpm: number;
  /** 1, 2 (la mesa va al doble) o 0,5 (a la mitad). */
  syncFactor: number;
}

interface SongEvents extends Record<string, unknown> {
  state: SongState;
}

/** Lo que la canción necesita de la mesa para sincronizarse. */
export interface SongHost {
  readonly clock: Clock;
  readonly running: boolean;
  /** Arranca la mesa en un instante del reloj de audio. */
  startTable(at: number): void;
  /** El BPM de la mesa cambia por la sincronización (puede estar programado para dentro de unos ms). */
  tableBpmChanged(bpm?: number): void;
}

const NUDGE_FINE_S = 0.01;
/** Tramo que analiza el detector en canciones largas: rápido y suficiente. */
const DETECT_WINDOW_S = 30;
const DEFAULT_SONG_BPM = 120;
const PROBE_TIMEOUT_MS = 3000;

/**
 * Duración leída de los metadatos, sin decodificar (D17: una canción de una hora ocupa más
 * de 1 GB decodificada). null si el navegador no la da: entonces se decide tras decodificar.
 */
function probeDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    const done = (d: number | null) => {
      clearTimeout(timer);
      audio.removeAttribute("src");
      URL.revokeObjectURL(url);
      resolve(d);
    };
    const timer = setTimeout(() => done(null), PROBE_TIMEOUT_MS);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => done(Number.isFinite(audio.duration) ? audio.duration : null);
    audio.onerror = () => done(null);
    audio.src = url;
  });
}

/**
 * Modo canción (spec fase2-modo-cancion): carga, reproducción, BPM, bucle A-B y Sync.
 * El audio lo hace SongPlayer; aquí está el estado y la relación con la mesa.
 */
export class Song extends Emitter<SongEvents> {
  private player: SongPlayer | null = null;
  private s: SongState = {
    status: "empty",
    name: "",
    message: null,
    duration: 0,
    playing: false,
    rate: 1,
    semitones: 0,
    filter: 0,
    vocal: 0,
    mono: false,
    bpm: DEFAULT_SONG_BPM,
    bpmEstimated: false,
    firstBeat: 0,
    a: null,
    b: null,
    loopOn: false,
    synced: false,
    syncBpm: DEFAULT_SONG_BPM,
    syncFactor: 1,
  };
  private readonly tapper = new TapTempo(2000, 5, clampSongBpm);
  /** BPM propio de la mesa antes de Sync: es el que se guarda en la sesión (D19). */
  private bpmBeforeSync: number | null = null;
  /** Cuenta las cargas: si llega otra mientras se decodifica, la anterior se descarta. */
  private loadId = 0;

  constructor(
    private readonly ctx: AudioContext,
    private readonly channel: Channel,
    private readonly host: SongHost,
  ) {
    super();
  }

  get state(): SongState {
    return this.s;
  }

  get position(): number {
    return this.player?.position ?? 0;
  }

  /** Sync activo con una canción cargada. */
  get syncActive(): boolean {
    return this.s.synced && this.player !== null;
  }

  /** BPM de la mesa que debe guardarse en la sesión, si Sync lo está ocupando. */
  get tableOwnBpm(): number | null {
    return this.s.synced ? this.bpmBeforeSync : null;
  }

  private set(patch: Partial<SongState>): void {
    this.s = { ...this.s, ...patch };
    const sync = syncedBpm(this.s.bpm, this.s.rate);
    this.s.syncBpm = sync.bpm;
    this.s.syncFactor = sync.factor;
    this.emit("state", this.s);
  }

  // ── Carga ────────────────────────────────────────────────────────────

  async load(file: File): Promise<void> {
    const id = ++this.loadId;
    this.pause();
    const prevName = this.s.name;
    this.set({ status: "loading", name: file.name, message: null });
    const tooLong = () =>
      this.set({
        status: this.player ? "ready" : "empty",
        name: this.player ? prevName : "",
        message: `«${file.name}» dura más de 12 minutos: es demasiado larga para cargarla entera.`,
      });
    const probed = await probeDuration(file);
    if (id !== this.loadId) return;
    if (probed !== null && probed > MAX_SONG_S) {
      tooLong();
      return;
    }
    let buffer: AudioBuffer;
    try {
      buffer = await this.ctx.decodeAudioData(await file.arrayBuffer());
    } catch {
      if (id !== this.loadId) return;
      this.set({
        status: this.player ? "ready" : "empty",
        name: this.player ? prevName : "",
        message: `No se puede leer «${file.name}»: no es un audio que entienda el navegador.`,
      });
      return;
    }
    if (id !== this.loadId) return;
    if (buffer.duration > MAX_SONG_S) {
      tooLong();
      return;
    }

    const [{ bpm, firstBeat, estimated }, player] = await Promise.all([
      this.detectBpm(buffer),
      SongPlayer.create(this.ctx, this.channel, buffer),
    ]);
    if (id !== this.loadId) {
      player.dispose();
      return;
    }
    this.player?.dispose();
    this.player = player;
    const mono = buffer.numberOfChannels < 2 || isEffectivelyMono(buffer.getChannelData(0), buffer.getChannelData(1));
    player.setRate(this.s.rate);
    player.setSemitones(this.s.semitones);
    player.setFilter(this.s.filter);
    player.setVocalRemoval(mono ? 0 : this.s.vocal);
    player.onEnd(() => this.set({ playing: false }));
    this.set({
      status: "ready",
      duration: buffer.duration,
      playing: false,
      mono,
      message: mono ? "Canción mono: Quitar voz no tiene efecto." : null,
      bpm,
      bpmEstimated: estimated,
      firstBeat,
      a: null,
      b: null,
      loopOn: false,
    });
    if (this.s.synced) this.applySyncBpm();
  }

  private async detectBpm(buffer: AudioBuffer): Promise<{ bpm: number; firstBeat: number; estimated: boolean }> {
    try {
      const long = buffer.duration > DETECT_WINDOW_S * 1.5;
      const offset = long ? buffer.duration * 0.25 : 0;
      const g = long ? await guess(buffer, offset, DETECT_WINDOW_S) : await guess(buffer);
      const bpm = clampSongBpm(g.bpm);
      return { bpm, firstBeat: normalizeFirstBeat(offset + g.offset, bpm), estimated: true };
    } catch {
      // Sin ritmo claro (o muy corta): se queda en 120 y se corrige a mano.
      return { bpm: DEFAULT_SONG_BPM, firstBeat: 0, estimated: false };
    }
  }

  dismissMessage(): void {
    if (this.s.message) this.set({ message: null });
  }

  // ── Reproducción ─────────────────────────────────────────────────────

  togglePlay(): void {
    if (this.s.playing) this.pause();
    else this.play();
  }

  play(): void {
    const p = this.player;
    if (!p) return;
    if (this.s.synced) {
      // D18: con Sync, la canción entra a compás con la mesa; si la mesa está parada, arrancan juntas.
      if (this.host.running) this.enterAtNextBar(barStartAtOrBefore(this.restartPosition(), this.s.bpm, this.s.firstBeat));
      else this.startTogether();
      return;
    }
    p.play(undefined, this.restartPosition());
    this.set({ playing: true });
  }

  pause(): void {
    if (!this.player?.playing) return;
    this.player.pause();
    this.set({ playing: false });
  }

  /** Al final de la canción, Play vuelve a empezar. */
  private restartPosition(): number {
    const p = this.player!;
    return p.position >= p.duration - 0.05 ? 0 : p.position;
  }

  seek(pos: number): void {
    const p = this.player;
    if (!p) return;
    // Saltar fuera del tramo apaga el bucle y deja las marcas (D21).
    const range = this.loopRange();
    if (this.s.loopOn && range && (pos < range.start || pos > range.end)) {
      this.s = { ...this.s, loopOn: false };
      p.setLoop(null);
    }
    if (this.s.synced && p.playing && this.host.running) {
      this.enterAtNextBar(barStartAtOrBefore(pos, this.s.bpm, this.s.firstBeat));
    } else {
      p.seek(pos);
    }
    this.emit("state", this.s);
  }

  /** Arranque conjunto con Sync: la mesa en el compás 1 y la canción en un inicio de compás. */
  startTogether(): void {
    const p = this.player;
    if (!p) return;
    const t0 = this.ctx.currentTime + p.latency + 0.05;
    const from = barStartAtOrBefore(this.restartPosition(), this.s.bpm, this.s.firstBeat);
    this.applySyncBpm();
    p.play(t0, from);
    this.host.startTable(t0);
    this.set({ playing: true });
  }

  /** La mesa ya suena: la canción entra en su siguiente compás, desde `from`. */
  private enterAtNextBar(from: number): void {
    const p = this.player!;
    let t = this.host.clock.nextBarTime();
    const bar = 4 * 4 * this.host.clock.stepSeconds;
    while (t < this.ctx.currentTime + p.latency) t += bar;
    p.play(t, from);
    this.set({ playing: true });
  }

  /** Vuelve a cuadrar la canción con la mesa (tras cambiar el BPM o el primer tiempo). */
  private resync(): void {
    const p = this.player;
    if (!p || !this.s.synced || !p.playing || !this.host.running) return;
    const t = this.host.clock.nextBarTime();
    const posThen = p.position + outputToSongSeconds(t - this.ctx.currentTime, this.s.rate);
    this.enterAtNextBar(nearestBarStart(posThen, this.s.bpm, this.s.firstBeat));
  }

  /** Lo llama la mesa al pararse. */
  onTableStop(): void {
    if (this.s.synced) this.pause();
  }

  // ── Ajustes ──────────────────────────────────────────────────────────

  setRate(rate: number): void {
    this.set({ rate });
    const p = this.player;
    if (!p) return;
    // Con Sync, mesa y canción cambian de tempo en el mismo instante y no se desfasan.
    const at = p.setRate(rate);
    if (this.s.synced) this.applySyncBpm(this.host.running ? at : undefined);
  }

  setSemitones(semitones: number): void {
    this.set({ semitones });
    this.player?.setSemitones(semitones);
  }

  setFilter(v: number): void {
    this.set({ filter: v });
    this.player?.setFilter(v);
  }

  setVocal(amount: number): void {
    this.set({ vocal: amount });
    this.player?.setVocalRemoval(this.s.mono ? 0 : amount);
  }

  // ── BPM y primer tiempo ──────────────────────────────────────────────

  setBpm(bpm: number): void {
    this.set({ bpm: clampSongBpm(bpm), bpmEstimated: false });
    this.afterGridChange();
  }

  doubleBpm(): void {
    this.setBpm(doubleBpm(this.s.bpm));
  }

  halveBpm(): void {
    this.setBpm(halveBpm(this.s.bpm));
  }

  tap(): void {
    const bpm = this.tapper.tap(performance.now());
    if (bpm !== null) this.setBpm(bpm);
  }

  /** Mueve el primer tiempo: `beats` tiempos enteros y `fine` pasos de 10 ms. */
  nudge(beats: number, fine = 0): void {
    const beat = beatSeconds(this.s.bpm);
    const bar = BEATS_PER_BAR * beat;
    const x = this.s.firstBeat + beats * beat + fine * NUDGE_FINE_S;
    // Módulo un compás: la rejilla es la misma y el primer tiempo queda cerca del principio.
    this.set({ firstBeat: ((x % bar) + bar) % bar });
    this.afterGridChange();
  }

  private afterGridChange(): void {
    if (!this.s.synced) return;
    this.applySyncBpm();
    this.resync();
  }

  // ── Bucle A-B ────────────────────────────────────────────────────────

  private mark(pos: number): number {
    return this.s.synced ? snapToBeat(pos, this.s.bpm, this.s.firstBeat) : pos;
  }

  setA(): void {
    if (!this.player) return;
    this.set({ a: this.mark(this.player.position) });
    this.applyLoop(true);
  }

  setB(): void {
    if (!this.player) return;
    this.set({ b: this.mark(this.player.position) });
    this.applyLoop(true);
  }

  toggleLoop(): void {
    if (this.s.a === null || this.s.b === null) return;
    this.set({ loopOn: !this.s.loopOn });
    this.applyLoop(false);
  }

  private applyLoop(enableIfComplete: boolean): void {
    const range = this.loopRange();
    if (range) this.set({ a: range.start, b: range.end, loopOn: enableIfComplete ? true : this.s.loopOn });
    const p = this.player;
    if (!p) return;
    const active = range && this.s.loopOn ? range : null;
    p.setLoop(active);
    // Fuera del tramo, el bucle empieza en A.
    if (active && (p.position < active.start || p.position > active.end)) p.seek(active.start);
  }

  private loopRange(): LoopRange | null {
    if (this.s.a === null || this.s.b === null || !this.player) return null;
    return normalizeLoop(this.s.a, this.s.b, this.player.duration);
  }

  // ── Sync ─────────────────────────────────────────────────────────────

  toggleSync(): void {
    if (!this.player && !this.s.synced) return;
    if (this.s.synced) {
      this.set({ synced: false });
      // La mesa se queda en el tempo que tenía, redondeado a su rejilla de BPM enteros.
      this.host.clock.setBpm(this.host.clock.bpm);
      this.bpmBeforeSync = null;
      this.host.tableBpmChanged();
      return;
    }
    this.bpmBeforeSync = this.host.clock.bpm;
    this.set({ synced: true });
    this.applySyncBpm();
    const p = this.player!;
    if (p.playing && this.host.running) this.resync();
    else if (p.playing) {
      // La canción sonaba sola: arrancan juntas desde el compás más cercano.
      const from = nearestBarStart(p.position, this.s.bpm, this.s.firstBeat);
      p.pause();
      p.seek(from);
      this.startTogether();
    }
  }

  private applySyncBpm(at?: number): void {
    if (!this.s.synced) return;
    const bpm = this.host.clock.setExactBpm(this.s.syncBpm, at);
    this.host.tableBpmChanged(bpm);
  }
}

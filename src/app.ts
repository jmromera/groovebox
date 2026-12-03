import * as Tone from "tone";
import type { Engine } from "./audio/engine";
import { guarded } from "./audio/instruments/safeTime";
import { Emitter } from "./emitter";
import { loadPatterns, type RowPatterns } from "./patterns";
import { KEYBOARD_NOTES } from "./patterns/theory";
import { ROW_IDS, type RowId } from "./patterns/types";
import type { Session } from "./session/session";
import { LIVE_PERC, liveEventKey, type LiveEvent } from "./sequencer/liveEvent";
import { Clock } from "./sequencer/clock";
import { applyPending, EMPTY_ROW, onStep, pressPad, type RowState } from "./sequencer/quantize";
import { LoopRecorder, type RecordedEvent, type RecStatus } from "./sequencer/recorder";
import type { StepPos } from "./sequencer/steps";
import { compensateStep, outputLatencySeconds } from "./sequencer/latency";
import { TapTempo } from "./sequencer/tapTempo";
import { Song, type SongHost } from "./song/song";


export type RowsState = Record<RowId, RowState>;

/** Canales con volumen propio en la mesa. */
export type MixId = RowId | "keys" | "perc" | "song";

export interface RecState {
  status: RecStatus;
  hasLoop: boolean;
}

interface AppEvents extends Record<string, unknown> {
  step: StepPos;
  beat: number;
  rows: RowsState;
  transport: boolean;
  bpm: number;
  /** El BPM lo marca la canción (Sync) y no se puede cambiar a mano. */
  bpmLock: boolean;
  rec: RecState;
  /** Cualquier cambio que deba guardarse en la sesión. */
  changed: void;
}


/** Fracción de la duración nominal que suena (deja aire entre notas repetidas). */
const GATE = 0.92;

/**
 * Controlador: une reloj, filas, grabador y motor. La UI solo habla con esta clase.
 */
export class App extends Emitter<AppEvents> implements SongHost {
  readonly patterns: RowPatterns = loadPatterns();
  readonly clock = new Clock();
  private rows: RowsState = Object.fromEntries(ROW_IDS.map((r) => [r, EMPTY_ROW])) as RowsState;
  private readonly recorder = new LoopRecorder<LiveEvent>(liveEventKey);
  private readonly held = new Map<string, RecordedEvent<LiveEvent> | null>();
  private readonly tapper = new TapTempo();
  private lastRec: RecState = { status: "idle", hasLoop: false };
  private fx = { filter: 0, reverb: 0.18, echo: false };
  readonly song: Song;

  constructor(readonly engine: Engine) {
    super();
    this.song = new Song(engine.context, engine.songChannel, this);
    let locked = false;
    this.song.on("state", (s) => {
      if (s.synced !== locked) this.emit("bpmLock", (locked = s.synced));
    });
    this.clock.onStep((pos, time) => this.tick(pos, time));
    this.clock.onStop(() => this.handleStop());
    // El eco se creó antes que el reloj (a 120 BPM, el valor por defecto de Tone).
    this.engine.syncEcho();
  }

  // ── Reloj ────────────────────────────────────────────────────────────

  private tick(pos: StepPos, time: number): void {
    // 1. Cuantización: los cambios pendientes entran al inicio del compás.
    let rowsChanged = false;
    for (const id of ROW_IDS) {
      const next = onStep(this.rows[id], pos.stepInBar);
      if (next !== this.rows[id]) {
        this.rows[id] = next;
        rowsChanged = true;
      }
    }
    if (rowsChanged) this.rows = { ...this.rows };

    // 2. Filas.
    this.playRows(pos, time);

    // 3. Loop grabado.
    const stepSec = this.clock.stepSeconds;
    for (const rec of this.recorder.step(pos.step)) {
      const e = rec.event;
      if (e.kind === "key") guarded("loop", () => this.engine.loop.keys.play([e.note], rec.dur * stepSec * GATE, time));
      else this.engine.loop.drums.trigger(e.voice, time);
    }

    // 4. UI, sincronizada con el audio.
    const rows = this.rows;
    const rec = this.recState();
    const recChanged = rec.status !== this.lastRec.status || rec.hasLoop !== this.lastRec.hasLoop;
    this.lastRec = rec;
    Tone.getDraw().schedule(() => {
      this.emit("step", pos);
      if (pos.stepInBar % 4 === 0) this.emit("beat", pos.stepInBar / 4);
      if (rowsChanged) this.emit("rows", rows);
      if (recChanged) this.emit("rec", rec);
    }, time);
  }

  private playRows(pos: StepPos, time: number): void {
    const { seq } = this.engine;
    const stepSec = this.clock.stepSeconds;

    const drums = this.rows.drums.active;
    if (drums !== null) {
      for (const hit of this.patterns.drums[drums]!.steps[pos.stepInBar]!) {
        seq.drums.trigger(hit.voice, time, hit.velocity);
      }
    }
    for (const id of ["bass", "chords", "melody"] as const) {
      const active = this.rows[id].active;
      if (active === null) continue;
      const ev = this.patterns[id][active]!.steps[pos.cycleStep];
      if (ev) guarded(id, () => seq[id].play(ev.notes, ev.dur * stepSec * GATE, time, ev.velocity));
    }
  }

  private handleStop(): void {
    this.recorder.onTransportStop();
    // Con el transporte parado los cambios se aplican al momento (D1).
    this.rows = Object.fromEntries(ROW_IDS.map((r) => [r, applyPending(this.rows[r])])) as RowsState;
    this.emit("rows", this.rows);
    this.emit("transport", false);
    this.emitRec();
    this.song.onTableStop();
  }

  // ── Transporte ───────────────────────────────────────────────────────

  get running(): boolean {
    return this.clock.running;
  }

  play(): void {
    if (this.running) return;
    // Con Sync, la mesa y la canción arrancan juntas (D18).
    if (this.song.syncActive) this.song.startTogether();
    else this.startTable();
  }

  /** Arranca la mesa ya o en un instante del reloj de audio. */
  startTable(at?: number): void {
    if (this.running) return;
    this.clock.start(at);
    this.emit("transport", true);
  }

  get bpmLocked(): boolean {
    return this.song.state.synced;
  }

  /** Lo llama la canción al cambiar el BPM sincronizado. */
  tableBpmChanged(bpm = this.clock.bpm): void {
    this.engine.syncEcho(bpm);
    this.emit("bpm", Math.round(bpm * 100) / 100);
  }

  stop(): void {
    this.clock.stop();
  }

  togglePlay(): void {
    if (this.running) this.stop();
    else this.play();
  }

  setBpm(bpm: number): void {
    if (this.bpmLocked) return;
    const v = this.clock.setBpm(bpm);
    this.engine.syncEcho();
    this.emit("bpm", v);
    this.emit("changed", undefined);
  }

  tap(): void {
    if (this.bpmLocked) return;
    const bpm = this.tapper.tap(performance.now());
    if (bpm !== null) this.setBpm(bpm);
  }

  // ── Filas ────────────────────────────────────────────────────────────

  getRows(): RowsState {
    return this.rows;
  }

  pressPad(row: RowId, pad: number): void {
    this.rows = { ...this.rows, [row]: pressPad(this.rows[row], pad, this.running) };
    this.emit("rows", this.rows);
    this.emit("changed", undefined);
  }

  private channel(id: MixId) {
    if (id === "keys") return this.engine.keysChannel;
    if (id === "perc") return this.engine.percChannel;
    if (id === "song") return this.engine.songChannel;
    return this.engine.rowChannels[id];
  }

  getVolume(id: MixId): number {
    return this.channel(id).volumeDb;
  }

  setVolume(id: MixId, db: number): void {
    this.channel(id).setVolume(db);
    this.emit("changed", undefined);
  }

  getMasterVolume(): number {
    return this.engine.bus.masterVolume;
  }

  setMasterVolume(db: number): void {
    this.engine.bus.setMasterVolume(db);
    this.emit("changed", undefined);
  }

  isRowMuted(row: RowId): boolean {
    return this.engine.rowChannels[row].muted;
  }

  setRowMute(row: RowId, muted: boolean): void {
    this.engine.rowChannels[row].setMute(muted);
    this.emit("changed", undefined);
  }

  // ── Directo ──────────────────────────────────────────────────────────

  keyDown(index: number): void {
    const note = KEYBOARD_NOTES[index];
    if (!note || this.held.has(note)) return;
    guarded("teclado", () => this.engine.live.keys.attack(note, Tone.immediate()));
    this.held.set(note, this.capture({ kind: "key", note }));
  }

  keyUp(index: number): void {
    const note = KEYBOARD_NOTES[index];
    if (!note || !this.held.has(note)) return;
    guarded("teclado", () => this.engine.live.keys.release(note, Tone.immediate()));
    const rec = this.held.get(note);
    if (rec && this.running) this.recorder.release(rec, this.heardStepNow());
    this.held.delete(note);
  }

  releaseAllKeys(): void {
    KEYBOARD_NOTES.forEach((_, i) => this.keyUp(i));
  }

  hitPerc(index: number): void {
    const voice = LIVE_PERC[index];
    if (!voice) return;
    this.engine.live.drums.trigger(voice, Tone.immediate(), 0.9);
    this.capture({ kind: "perc", voice });
  }

  private capture(e: LiveEvent): RecordedEvent<LiveEvent> | null {
    if (!this.running) return null;
    const rec = this.recorder.capture(this.heardStepNow(), e);
    if (rec && !this.lastRec.hasLoop) this.emitRec();
    return rec;
  }

  // ── Grabación ────────────────────────────────────────────────────────

  /** Latencia de salida que informa el navegador ahora mismo (puede cambiar de dispositivo). */
  outputLatency(): number {
    const ctx = Tone.getContext().rawContext as Partial<AudioContext>;
    return outputLatencySeconds(ctx.outputLatency, ctx.baseLatency);
  }

  /** Paso que estaba sonando por los altavoces en este instante (spec latencia-grabacion). */
  private heardStepNow(): number {
    return compensateStep(this.clock.floatStepNow(), this.outputLatency(), this.clock.stepSeconds);
  }

  /** Grabar: arma para el siguiente compás (arranca el transporte si hace falta); si ya graba, cancela. */
  toggleRecord(): void {
    if (this.recorder.status !== "idle") {
      this.recorder.cancel();
    } else {
      if (!this.running) this.play();
      this.recorder.arm(this.heardStepNow());
    }
    this.emitRec();
  }

  clearLoop(): void {
    this.recorder.clear();
    this.emitRec();
  }

  private recState(): RecState {
    return { status: this.recorder.status, hasLoop: this.recorder.hasLoop };
  }

  private emitRec(): void {
    this.lastRec = this.recState();
    this.emit("rec", this.lastRec);
  }

  // ── Efectos ──────────────────────────────────────────────────────────

  get filter(): number {
    return this.fx.filter;
  }

  get reverb(): number {
    return this.fx.reverb;
  }

  get echo(): boolean {
    return this.fx.echo;
  }

  setFilter(v: number): void {
    this.fx.filter = v;
    this.engine.bus.setFilter(v);
    this.emit("changed", undefined);
  }

  setReverb(wet: number): void {
    this.fx.reverb = wet;
    this.engine.bus.setReverb(wet);
    this.emit("changed", undefined);
  }

  setEcho(on: boolean): void {
    this.fx.echo = on;
    this.engine.setEcho(on);
    this.emit("changed", undefined);
  }

  // ── Sesión ───────────────────────────────────────────────────────────

  /** Estado completo de la mesa, para guardarlo. Los cambios pendientes cuentan como hechos. */
  getSession(): Session {
    const rows = Object.fromEntries(
      ROW_IDS.map((id) => [
        id,
        {
          active: applyPending(this.rows[id]).active,
          volume: this.getVolume(id),
          muted: this.isRowMuted(id),
        },
      ]),
    ) as Session["rows"];
    return {
      // Con Sync se guarda el tempo propio de la mesa: la canción no se guarda (D16, D19).
      bpm: this.song.tableOwnBpm ?? this.clock.bpm,
      rows,
      keysVolume: this.getVolume("keys"),
      percVolume: this.getVolume("perc"),
      masterVolume: this.getMasterVolume(),
      filter: this.fx.filter,
      reverb: this.fx.reverb,
      echo: this.fx.echo,
      loop: this.recorder.snapshot(),
    };
  }

  /** Aplica una sesión guardada. Pensado para el arranque, con el transporte parado. */
  applySession(s: Session): void {
    this.clock.setBpm(s.bpm);
    this.engine.syncEcho();
    for (const id of ROW_IDS) {
      this.rows[id] = { active: s.rows[id].active, pending: null };
      this.engine.rowChannels[id].setVolume(s.rows[id].volume);
      this.engine.rowChannels[id].setMute(s.rows[id].muted);
    }
    this.rows = { ...this.rows };
    this.engine.keysChannel.setVolume(s.keysVolume);
    this.engine.percChannel.setVolume(s.percVolume);
    this.engine.bus.setMasterVolume(s.masterVolume);
    this.fx = { filter: s.filter, reverb: s.reverb, echo: s.echo };
    this.engine.bus.setFilter(s.filter);
    this.engine.bus.setReverb(s.reverb);
    this.engine.setEcho(s.echo);
    if (s.loop) this.recorder.restore(s.loop);
    else this.recorder.clear();
    this.lastRec = this.recState();
  }

  getRecState(): RecState {
    return this.recState();
  }
}

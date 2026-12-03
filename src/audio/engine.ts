import * as Tone from "tone";
import type { RowId } from "../patterns/types";
import { createDrumKit, type DrumKit } from "./instruments/drums";
import { createBass, createChords, createKeys, createLead, type NoteInstrument } from "./instruments/tonal";
import { MasterBus, type Channel } from "./masterBus";

const ECHO_WET = 0.32;

/**
 * Motor de audio. Instancias separadas para secuencia, directo y loop grabado,
 * porque los sintes monofónicos fallan si se disparan dos veces en el mismo instante.
 */
export interface Engine {
  /** AudioContext nativo compartido por Tone y los nodos propios (ADR 0005). */
  context: AudioContext;
  bus: MasterBus;
  rowChannels: Record<RowId, Channel>;
  keysChannel: Channel;
  percChannel: Channel;
  /** Canal de la canción (modo canción). */
  songChannel: Channel;
  seq: { drums: DrumKit; bass: NoteInstrument; chords: NoteInstrument; melody: NoteInstrument };
  live: { keys: NoteInstrument; drums: DrumKit };
  loop: { keys: NoteInstrument; drums: DrumKit };
  setEcho(on: boolean): void;
  /** Reajusta el eco al tempo actual (corchea con puntillo). */
  /** Ajusta el eco a corchea con puntillo del BPM actual, o del que se indique (si va a cambiar). */
  syncEcho(bpm?: number): void;
  /** Tiempo actual del eco en segundos. */
  echoTime(): number;
}

/** Debe llamarse dentro de un gesto del usuario (desbloqueo de audio en iOS). */
export async function createEngine(): Promise<Engine> {
  // Contexto nativo compartido con Tone (ADR 0005): el time-stretch de la canción es un
  // AudioWorkletNode y necesita el AudioContext real, no el envoltorio que usa Tone.
  const native = new AudioContext({ latencyHint: "interactive" });
  Tone.setContext(new Tone.Context(native));
  await Tone.start();

  const bus = new MasterBus();
  const rowChannels: Record<RowId, Channel> = {
    drums: bus.createChannel("drums", { volumeDb: 0 }),
    bass: bus.createChannel("bass", { volumeDb: -2 }),
    chords: bus.createChannel("chords", { volumeDb: -3 }),
    melody: bus.createChannel("melody", { volumeDb: -4 }),
  };
  const echo = new Tone.FeedbackDelay({ delayTime: "8n.", feedback: 0.35, wet: 0 });
  const keysChannel = bus.createChannel("keys", { insert: echo, volumeDb: -2 });
  const percChannel = bus.createChannel("perc", { volumeDb: 0 });
  const songChannel = bus.createChannel("song", { volumeDb: -3 });

  const engine: Engine = {
    context: native,
    bus,
    rowChannels,
    keysChannel,
    percChannel,
    songChannel,
    seq: {
      drums: createDrumKit(rowChannels.drums.input),
      bass: createBass(rowChannels.bass.input),
      chords: createChords(rowChannels.chords.input),
      melody: createLead(rowChannels.melody.input),
    },
    // El loop del teclado comparte canal (y eco) con el directo: decisión D2.
    live: { keys: createKeys(keysChannel.input), drums: createDrumKit(percChannel.input) },
    loop: { keys: createKeys(keysChannel.input), drums: createDrumKit(percChannel.input) },
    setEcho(on) {
      echo.wet.rampTo(on ? ECHO_WET : 0, 0.05);
    },
    syncEcho(bpm?: number) {
      // Corchea con puntillo = 3/4 de tiempo.
      const seconds = bpm ? (60 / bpm) * 0.75 : Tone.Time("8n.").toSeconds();
      echo.delayTime.rampTo(seconds, 0.1);
    },
    echoTime() {
      return Tone.Time(echo.delayTime.value).toSeconds();
    },
  };

  await bus.ready;
  return engine;
}

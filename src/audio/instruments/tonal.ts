import * as Tone from "tone";
import { StrictTime } from "./safeTime";

/** Interfaz común de los instrumentos con notas. */
export interface NoteInstrument {
  /** Nota con duración en segundos. */
  play(notes: string[], duration: number, time: number, velocity?: number): void;
  attack(note: string, time?: number, velocity?: number): void;
  release(note: string, time?: number): void;
}

export function createBass(out: Tone.InputNode): NoteInstrument {
  const synth = new Tone.MonoSynth({
    oscillator: { type: "sawtooth" },
    filter: { Q: 3, type: "lowpass", rolloff: -24 },
    envelope: { attack: 0.005, decay: 0.2, sustain: 0.6, release: 0.12 },
    filterEnvelope: { attack: 0.002, decay: 0.18, sustain: 0.25, release: 0.2, baseFrequency: 90, octaves: 3.2 },
    volume: -8,
  }).connect(out);
  const clock = new StrictTime();
  return {
    play(notes, duration, time, velocity = 0.8) {
      const note = notes[0];
      if (note) synth.triggerAttackRelease(note, duration, clock.next(time), velocity);
    },
    attack(note, time, velocity) {
      synth.triggerAttack(note, time, velocity);
    },
    release(_note, time) {
      synth.triggerRelease(time);
    },
  };
}

export function createChords(out: Tone.InputNode): NoteInstrument {
  const filter = new Tone.Filter({ type: "lowpass", frequency: 2400, Q: 0.6 }).connect(out);
  const synth = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: "fatsawtooth", count: 3, spread: 22 },
    envelope: { attack: 0.02, decay: 0.3, sustain: 0.55, release: 0.5 },
    volume: -20,
  }).connect(filter);
  synth.maxPolyphony = 16;
  return {
    play(notes, duration, time, velocity = 0.7) {
      synth.triggerAttackRelease(notes, duration, time, velocity);
    },
    attack(note, time, velocity) {
      synth.triggerAttack(note, time, velocity);
    },
    release(note, time) {
      synth.triggerRelease(note, time);
    },
  };
}

export function createLead(out: Tone.InputNode): NoteInstrument {
  const synth = new Tone.MonoSynth({
    oscillator: { type: "square" },
    filter: { Q: 1, type: "lowpass", rolloff: -12 },
    envelope: { attack: 0.01, decay: 0.15, sustain: 0.5, release: 0.25 },
    filterEnvelope: { attack: 0.01, decay: 0.2, sustain: 0.4, release: 0.3, baseFrequency: 700, octaves: 2.5 },
    portamento: 0.01,
    volume: -16,
  }).connect(out);
  const clock = new StrictTime();
  return {
    play(notes, duration, time, velocity = 0.75) {
      const note = notes[0];
      if (note) synth.triggerAttackRelease(note, duration, clock.next(time), velocity);
    },
    attack(note, time, velocity) {
      synth.triggerAttack(note, time, velocity);
    },
    release(_note, time) {
      synth.triggerRelease(time);
    },
  };
}

/** Teclado en directo: FM polifónico. */
export function createKeys(out: Tone.InputNode): NoteInstrument {
  const synth = new Tone.PolySynth(Tone.FMSynth, {
    harmonicity: 3,
    modulationIndex: 8,
    oscillator: { type: "sine" },
    modulation: { type: "triangle" },
    envelope: { attack: 0.005, decay: 0.4, sustain: 0.35, release: 0.6 },
    modulationEnvelope: { attack: 0.005, decay: 0.25, sustain: 0.2, release: 0.4 },
    volume: -12,
  }).connect(out);
  synth.maxPolyphony = 16;
  return {
    play(notes, duration, time, velocity = 0.8) {
      synth.triggerAttackRelease(notes, duration, time, velocity);
    },
    attack(note, time, velocity = 0.8) {
      synth.triggerAttack(note, time, velocity);
    },
    release(note, time) {
      synth.triggerRelease(note, time);
    },
  };
}

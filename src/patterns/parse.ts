/** Parseo de patrones de texto a eventos por paso (ADR 0003). Módulo puro. */

import { STEPS_PER_BAR, STEPS_PER_CYCLE } from "../sequencer/steps";
import { chordDegreeOffset, midiToNote, pentatonicMidi, PROGRESSION } from "./theory";
import type {
  DrumHit,
  DrumPattern,
  DrumPatternDef,
  DrumVoice,
  NoteEvent,
  NotePattern,
  NotePatternDef,
} from "./types";

export type NoteKind = "bass" | "chords" | "melody";

const IGNORED = /[\s|]/g;

const ALLOWED: Record<NoteKind | "drums", RegExp> = {
  drums: /^[xX.]$/,
  bass: /^[1358.\-]$/,
  chords: /^[c1358.\-]$/,
  melody: /^[0-9.\-]$/,
};

const VELOCITY = { normal: 0.75, accent: 1 };

export class PatternError extends Error {
  constructor(pattern: string, detail: string) {
    super(`Patrón "${pattern}": ${detail}`);
    this.name = "PatternError";
  }
}

/** Quita separadores y valida los caracteres. */
export function tokenize(src: string, allowed: RegExp, pattern: string): string[] {
  const tokens = [...src.replace(IGNORED, "")];
  tokens.forEach((ch, i) => {
    if (!allowed.test(ch)) throw new PatternError(pattern, `carácter "${ch}" no válido en el paso ${i + 1}`);
  });
  return tokens;
}

export function parseDrumPattern(def: DrumPatternDef): DrumPattern {
  const steps: DrumHit[][] = Array.from({ length: STEPS_PER_BAR }, () => []);
  for (const [voice, line] of Object.entries(def.voices) as [DrumVoice, string][]) {
    const tokens = tokenize(line, ALLOWED.drums, def.name);
    if (tokens.length !== STEPS_PER_BAR) {
      throw new PatternError(def.name, `la voz "${voice}" tiene ${tokens.length} pasos (deben ser ${STEPS_PER_BAR})`);
    }
    tokens.forEach((ch, i) => {
      if (ch !== ".") steps[i]!.push({ voice, velocity: ch === "X" ? VELOCITY.accent : VELOCITY.normal });
    });
  }
  return { name: def.name, steps };
}

/** Convierte un token en notas según el tipo de fila y el acorde del compás. */
export function resolveToken(kind: NoteKind, token: string, chordIdx: number): string[] {
  const chord = PROGRESSION[chordIdx]!;
  switch (kind) {
    case "bass":
      return [midiToNote(chord.bassRoot + chordDegreeOffset(token, chord))];
    case "chords":
      if (token === "c") return chord.voicing.map(midiToNote);
      return [midiToNote(chord.root + chordDegreeOffset(token, chord))];
    case "melody":
      return [midiToNote(pentatonicMidi(Number(token)))];
  }
}

export function parseNotePattern(def: NotePatternDef, kind: NoteKind): NotePattern {
  const barCount = def.bars.length;
  if (![1, 2, 4].includes(barCount)) {
    throw new PatternError(def.name, `tiene ${barCount} compases (deben ser 1, 2 o 4)`);
  }
  const bars = def.bars.map((b, i) => {
    const tokens = tokenize(b, ALLOWED[kind], def.name);
    if (tokens.length !== STEPS_PER_BAR) {
      throw new PatternError(def.name, `el compás ${i + 1} tiene ${tokens.length} pasos (deben ser ${STEPS_PER_BAR})`);
    }
    return tokens;
  });
  // Se repite hasta llenar el ciclo de 4 compases.
  const tokens = Array.from({ length: STEPS_PER_CYCLE }, (_, i) => {
    const bar = Math.floor(i / STEPS_PER_BAR);
    return bars[bar % barCount]![i % STEPS_PER_BAR]!;
  });

  const steps: (NoteEvent | null)[] = new Array(STEPS_PER_CYCLE).fill(null);
  tokens.forEach((ch, i) => {
    if (ch === "-") {
      const prev = tokens.slice(0, i).reverse().find((t) => t !== "-");
      if (prev === undefined || prev === ".") {
        throw new PatternError(def.name, `"-" sin nota que mantener en el paso ${i + 1}`);
      }
      return;
    }
    if (ch === ".") return;
    let dur = 1;
    while (i + dur < STEPS_PER_CYCLE && tokens[i + dur] === "-") dur++;
    const chordIdx = Math.floor(i / STEPS_PER_BAR);
    steps[i] = { notes: resolveToken(kind, ch, chordIdx), dur, velocity: VELOCITY.normal };
  });
  return { name: def.name, steps };
}

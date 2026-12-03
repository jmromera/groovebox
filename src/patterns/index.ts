import { BASS_PATTERNS } from "./bass";
import { CHORD_PATTERNS } from "./chords";
import { DRUM_PATTERNS } from "./drums";
import { MELODY_PATTERNS } from "./melody";
import { parseDrumPattern, parseNotePattern } from "./parse";
import type { DrumPattern, NotePattern } from "./types";

export interface RowPatterns {
  drums: DrumPattern[];
  bass: NotePattern[];
  chords: NotePattern[];
  melody: NotePattern[];
}

/** Parsea todos los patrones de datos. Lanza PatternError si alguno es inválido. */
export function loadPatterns(): RowPatterns {
  return {
    drums: DRUM_PATTERNS.map(parseDrumPattern),
    bass: BASS_PATTERNS.map((d) => parseNotePattern(d, "bass")),
    chords: CHORD_PATTERNS.map((d) => parseNotePattern(d, "chords")),
    melody: MELODY_PATTERNS.map((d) => parseNotePattern(d, "melody")),
  };
}

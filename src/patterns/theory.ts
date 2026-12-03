/** Armonía fija: La menor, progresión Am – F – C – G. Módulo puro. */

export interface ChordInfo {
  name: string;
  /** Raíz para el bajo (MIDI). */
  bassRoot: number;
  /** Raíz para arpegios y notas sueltas (MIDI). */
  root: number;
  /** Intervalo de la tercera (3 menor, 4 mayor). */
  third: number;
  /** Voicing del acorde completo, con conducción de voces cercana. */
  voicing: number[];
}

export const PROGRESSION: readonly ChordInfo[] = [
  { name: "Am", bassRoot: 45, root: 57, third: 3, voicing: [57, 60, 64] }, // A3 C4 E4
  { name: "F", bassRoot: 41, root: 53, third: 4, voicing: [57, 60, 65] }, // A3 C4 F4
  { name: "C", bassRoot: 48, root: 60, third: 4, voicing: [55, 60, 64] }, // G3 C4 E4
  { name: "G", bassRoot: 43, root: 55, third: 4, voicing: [55, 59, 62] }, // G3 B3 D4
];

/** Clases de altura de La menor natural (A B C D E F G). */
export const A_MINOR_PITCH_CLASSES: ReadonlySet<number> = new Set([9, 11, 0, 2, 4, 5, 7]);

const PENTA_INTERVALS = [0, 3, 5, 7, 10]; // A C D E G
const PENTA_BASE = 57; // A3

/** Grado de la pentatónica de La menor (0 = A3, 5 = A4…). */
export function pentatonicMidi(degree: number): number {
  const octave = Math.floor(degree / PENTA_INTERVALS.length);
  const idx = degree - octave * PENTA_INTERVALS.length;
  return PENTA_BASE + 12 * octave + PENTA_INTERVALS[idx]!;
}

/** Desplazamiento de un grado relativo al acorde (`1`, `3`, `5`, `8`). */
export function chordDegreeOffset(degree: string, chord: ChordInfo): number {
  switch (degree) {
    case "1":
      return 0;
    case "3":
      return chord.third;
    case "5":
      return 7;
    case "8":
      return 12;
    default:
      throw new Error(`Grado de acorde no válido: "${degree}"`);
  }
}

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export function midiToNote(midi: number): string {
  return `${NOTE_NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;
}

export function noteToMidi(note: string): number {
  const m = /^([A-G]#?)(-?\d+)$/.exec(note);
  if (!m) throw new Error(`Nota no válida: "${note}"`);
  return NOTE_NAMES.indexOf(m[1]!) + 12 * (Number(m[2]) + 1);
}

/** Teclado en directo: A C D E G A C D (pentatónica desde A4). */
export const KEYBOARD_NOTES: readonly string[] = [5, 6, 7, 8, 9, 10, 11, 12].map((d) =>
  midiToNote(pentatonicMidi(d)),
);

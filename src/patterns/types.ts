/** Tipos del modelo de patrones (ADR 0003). Módulo puro. */

export type DrumVoice = "kick" | "snare" | "hat" | "ohat" | "clap" | "crash";
export const DRUM_VOICES: readonly DrumVoice[] = ["kick", "snare", "hat", "ohat", "clap", "crash"];

export type RowId = "drums" | "bass" | "chords" | "melody";
export const ROW_IDS: readonly RowId[] = ["drums", "bass", "chords", "melody"];

/**
 * Definición de batería: un string de 16 pasos por voz.
 * `x` golpe, `X` acento, `.` silencio. Espacios y `|` se ignoran.
 */
export interface DrumPatternDef {
  name: string;
  voices: Partial<Record<DrumVoice, string>>;
}

/**
 * Definición tonal: 1, 2 o 4 compases de 16 pasos que se repiten sobre los 4 acordes.
 * `.` silencio, `-` mantener la nota anterior. Las notas dependen del tipo de fila:
 * - bajo:    `1` raíz, `3` tercera, `5` quinta, `8` octava (relativas al acorde)
 * - acordes: `c` acorde completo, `1 3 5 8` nota suelta del acorde
 * - melodía: `0`–`9` grado de la pentatónica de La menor (0 = A3)
 */
export interface NotePatternDef {
  name: string;
  bars: string[];
}

export interface DrumHit {
  voice: DrumVoice;
  velocity: number;
}

export interface NoteEvent {
  notes: string[];
  /** Duración en pasos (semicorcheas). */
  dur: number;
  velocity: number;
}

export interface DrumPattern {
  name: string;
  /** 16 pasos; cada uno con 0+ golpes. */
  steps: DrumHit[][];
}

export interface NotePattern {
  name: string;
  /** 64 pasos (4 compases); null = no empieza nada en ese paso. */
  steps: (NoteEvent | null)[];
}

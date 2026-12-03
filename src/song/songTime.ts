/**
 * Matemática de tiempo de la canción: beats, bucle A-B, BPM y sincronización. Módulo puro.
 * Las posiciones están en segundos de la canción original (antes de cambiar la velocidad).
 */

import { BPM_MAX, BPM_MIN } from "../sequencer/tapTempo";

export const SONG_BPM_MIN = 40;
export const SONG_BPM_MAX = 240;
export const MIN_LOOP_S = 0.1;
export const MAX_SONG_S = 12 * 60;
export const BEATS_PER_BAR = 4;

/** Duración de un beat, en segundos de la canción. */
export function beatSeconds(bpm: number): number {
  return 60 / bpm;
}

/** Beat (con decimales) en una posición. El beat 0 está en `firstBeat`. */
export function positionToBeat(pos: number, bpm: number, firstBeat: number): number {
  return (pos - firstBeat) / beatSeconds(bpm);
}

export function beatToPosition(beat: number, bpm: number, firstBeat: number): number {
  return firstBeat + beat * beatSeconds(bpm);
}

/** Posición del beat más cercano. */
export function snapToBeat(pos: number, bpm: number, firstBeat: number): number {
  return beatToPosition(Math.round(positionToBeat(pos, bpm, firstBeat)), bpm, firstBeat);
}

/**
 * Inicio del compás en el que está `pos` (o el primer tiempo si `pos` es anterior).
 * Sirve para que, al arrancar sincronizados, la canción empiece en un compás.
 */
export function barStartAtOrBefore(pos: number, bpm: number, firstBeat: number): number {
  if (pos <= firstBeat) return firstBeat;
  const bar = Math.floor(positionToBeat(pos, bpm, firstBeat) / BEATS_PER_BAR + 1e-6);
  return beatToPosition(bar * BEATS_PER_BAR, bpm, firstBeat);
}

export interface LoopRange {
  start: number;
  end: number;
}

/**
 * Normaliza un tramo A-B: intercambia si B < A, lo limita a la canción y garantiza la
 * duración mínima. Devuelve null si no cabe un tramo mínimo.
 */
export function normalizeLoop(a: number, b: number, duration: number): LoopRange | null {
  if (!(duration >= MIN_LOOP_S)) return null;
  let start = Math.max(0, Math.min(a, b, duration));
  let end = Math.min(duration, Math.max(a, b, 0));
  if (end - start < MIN_LOOP_S) {
    end = Math.min(duration, start + MIN_LOOP_S);
    start = end - MIN_LOOP_S;
  }
  return { start, end };
}

export interface SyncedBpm {
  /** BPM que debe tener la mesa. */
  bpm: number;
  /** 1 = igual; 2 = la mesa va al doble; 0.5 = a la mitad. */
  factor: number;
}

/** BPM de la mesa sincronizada: BPM de la canción × velocidad, llevado a 60–180 con ×2 / ÷2. */
export function syncedBpm(songBpm: number, rate: number): SyncedBpm {
  let bpm = songBpm * rate;
  let factor = 1;
  if (!(bpm > 0) || !Number.isFinite(bpm)) return { bpm: 100, factor: 1 };
  while (bpm < BPM_MIN) {
    bpm *= 2;
    factor *= 2;
  }
  while (bpm > BPM_MAX) {
    bpm /= 2;
    factor /= 2;
  }
  return { bpm: Math.round(bpm * 100) / 100, factor };
}

/** Ajusta un BPM de canción al rango permitido, con dos decimales. */
export function clampSongBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return 120;
  return Math.round(Math.min(SONG_BPM_MAX, Math.max(SONG_BPM_MIN, bpm)) * 100) / 100;
}

/** ×2, si cabe en el rango; si no, lo deja igual. */
export function doubleBpm(bpm: number): number {
  return bpm * 2 <= SONG_BPM_MAX ? clampSongBpm(bpm * 2) : bpm;
}

/** ÷2, si cabe en el rango; si no, lo deja igual. */
export function halveBpm(bpm: number): number {
  return bpm / 2 >= SONG_BPM_MIN ? clampSongBpm(bpm / 2) : bpm;
}

/** "m:ss" para mostrar posiciones. */
export function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Inicio de compás más cercano a `pos` (para resincronizar sin saltar casi un compás atrás). */
export function nearestBarStart(pos: number, bpm: number, firstBeat: number): number {
  if (pos <= firstBeat) return firstBeat;
  const bar = Math.round(positionToBeat(pos, bpm, firstBeat) / BEATS_PER_BAR);
  return beatToPosition(bar * BEATS_PER_BAR, bpm, firstBeat);
}

/** Segundos que se oyen para recorrer `songSeconds` de canción a una velocidad. */
export function songToOutputSeconds(songSeconds: number, rate: number): number {
  return songSeconds / rate;
}

/** Segundos de canción que se recorren en `outputSeconds` a una velocidad. */
export function outputToSongSeconds(outputSeconds: number, rate: number): number {
  return outputSeconds * rate;
}

/**
 * Primer tiempo normalizado al primer beat de la canción (entre 0 y un beat).
 * El detector lo da relativo al tramo analizado.
 */
export function normalizeFirstBeat(offset: number, bpm: number): number {
  const beat = beatSeconds(bpm);
  return ((offset % beat) + beat) % beat;
}

/**
 * ¿Los dos canales son (casi) iguales? Entonces la canción es mono en la práctica y quitar
 * el centro la dejaría en silencio (D20). Mira una muestra de cada `stride`.
 */
export function isEffectivelyMono(left: Float32Array, right: Float32Array, stride = 64): boolean {
  let diff = 0;
  let sum = 0;
  for (let i = 0; i < left.length && i < right.length; i += stride) {
    const l = left[i]!;
    const r = right[i]!;
    diff += (l - r) * (l - r);
    sum += l * l + r * r;
  }
  if (sum === 0) return true;
  // Diferencia más de 40 dB por debajo de la señal.
  return diff / sum < 1e-4;
}

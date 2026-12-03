/** Eventos tocados en directo (teclado y percusión). Módulo puro. */
import type { DrumVoice } from "../patterns/types";

export type LiveEvent = { kind: "key"; note: string } | { kind: "perc"; voice: DrumVoice };

/** Pads de percusión en directo, en orden (Z X C V). */
export const LIVE_PERC: readonly DrumVoice[] = ["kick", "snare", "crash", "clap"];

/** Clave para no grabar dos veces el mismo evento en el mismo paso. */
export function liveEventKey(e: LiveEvent): string {
  return e.kind === "key" ? `k:${e.note}` : `p:${e.voice}`;
}

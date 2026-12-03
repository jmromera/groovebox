import type { App, MixId } from "../app";
import { createKnob } from "./knob";

const MIN_DB = -30;
const MAX_DB = 6;

const NAMES: Record<MixId, string> = {
  drums: "batería",
  bass: "bajo",
  chords: "acordes",
  melody: "melodía",
  keys: "teclado",
  perc: "percusión",
  song: "la canción",
};

const formatDb = (v: number) => (v <= MIN_DB ? "−∞" : `${v > 0 ? "+" : ""}${v.toFixed(0)} dB`);
const toDb = (v: number) => (v <= MIN_DB ? -Infinity : v);

/** Knob de volumen (dB) para un canal; al mínimo silencia del todo. */
export function createVolumeKnob(app: App, id: MixId, color: string, label = "Vol"): HTMLElement {
  return createKnob({
    label,
    ariaLabel: `Volumen de ${NAMES[id]}`,
    min: MIN_DB,
    max: MAX_DB,
    value: app.getVolume(id),
    step: 0.5,
    color,
    format: formatDb,
    onInput: (v) => app.setVolume(id, toDb(v)),
  });
}

/** Volumen maestro, al final de la cadena (después del limiter). */
export function createMasterKnob(app: App): HTMLElement {
  return createKnob({
    label: "Volumen",
    ariaLabel: "Volumen general",
    min: MIN_DB,
    max: MAX_DB,
    value: app.getMasterVolume(),
    defaultValue: 0,
    step: 0.5,
    color: "#ffffff",
    format: formatDb,
    onInput: (v) => app.setMasterVolume(toDb(v)),
  });
}

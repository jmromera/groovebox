import type { App } from "../app";
import { LIVE_PERC } from "../sequencer/liveEvent";
import { KEYBOARD_NOTES } from "../patterns/theory";
import { h, onPress } from "./dom";
import { createVolumeKnob } from "./volume";

export const KEY_LETTERS = ["A", "S", "D", "F", "G", "H", "J", "K"] as const;
export const PERC_LETTERS = ["Z", "X", "C", "V"] as const;
const PERC_NAMES: Record<(typeof LIVE_PERC)[number], string> = {
  kick: "Bombo",
  snare: "Caja",
  crash: "Platillo",
  clap: "Palmada",
  hat: "Charles",
  ohat: "Charles abierto",
};

/** Elementos que el atajo de teclado también ilumina. */
export interface PerformEls {
  el: HTMLElement;
  keys: HTMLElement[];
  percs: HTMLElement[];
}

export function createPerform(app: App): PerformEls {
  // ── Teclado ──
  const keys = KEYBOARD_NOTES.map((note, i) => {
    const name = note.replace(/\d+$/, "");
    const key = h("button", { class: "key", type: "button", "aria-label": `Nota ${note}` },
      name, h("small", {}, KEY_LETTERS[i]!));
    key.style.setProperty("--h", String(i * 42));
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      key.setPointerCapture(e.pointerId);
      key.classList.add("is-down");
      app.keyDown(i);
    };
    const up = () => {
      if (!key.classList.contains("is-down")) return;
      key.classList.remove("is-down");
      app.keyUp(i);
    };
    key.addEventListener("pointerdown", down);
    key.addEventListener("pointerup", up);
    key.addEventListener("pointercancel", up);
    key.addEventListener("lostpointercapture", up);
    key.addEventListener("click", (e) => {
      if (e.detail !== 0) return; // Enter/Espacio con foco: nota corta
      app.keyDown(i);
      setTimeout(() => app.keyUp(i), 150);
    });
    return key;
  });

  // ── Percusión ──
  const percs = LIVE_PERC.map((voice, i) => {
    const pad = h("button", { class: "pad", type: "button", "aria-label": PERC_NAMES[voice] },
      PERC_NAMES[voice], h("small", {}, PERC_LETTERS[i]!));
    onPress(pad, () => app.hitPerc(i));
    const flash = () => {
      pad.classList.add("is-down");
      setTimeout(() => pad.classList.remove("is-down"), 90);
    };
    pad.addEventListener("pointerdown", flash);
    return pad;
  });

  // ── Grabación ──
  const recBtn = h("button", { class: "rec__btn", type: "button", "aria-label": "Grabar loop", "aria-keyshortcuts": "R", title: "Grabar (R)" }, "REC");
  const clear = h("button", { class: "chip", type: "button", disabled: true }, "Borrar");
  const status = h("div", { class: "rec__status", role: "status" });
  const rec = h("div", { class: "rec panel", "data-status": "idle" },
    h("span", { class: "label" }, "Loop · 2 compases"), recBtn, status, clear);
  onPress(recBtn, () => app.toggleRecord());
  onPress(clear, () => app.clearLoop());
  const renderRec = ({ status: s, hasLoop }: { status: string; hasLoop: boolean }) => {
    rec.dataset.status = s;
    clear.disabled = !hasLoop;
    status.textContent =
      s === "armed" ? "Espera al compás…" : s === "recording" ? "Grabando" : hasLoop ? "Loop listo" : "Sin loop";
  };
  app.on("rec", renderRec);
  renderRec(app.getRecState());

  const el = h(
    "div",
    { class: "perform" },
    h("section", { class: "panel", "aria-label": "Teclado" },
      h("div", { class: "panel__head" },
        h("span", { class: "label" }, "Teclado · A S D F G H J K"),
        createVolumeKnob(app, "keys", "#ff9ad5")),
      h("div", { class: "keys" }, ...keys)),
    h("section", { class: "panel", "aria-label": "Percusión" },
      h("div", { class: "panel__head" },
        h("span", { class: "label" }, "Percusión · Z X C V"),
        createVolumeKnob(app, "perc", "var(--c-perc)")),
      h("div", { class: "perc" }, ...percs)),
    rec,
  );
  return { el, keys, percs };
}

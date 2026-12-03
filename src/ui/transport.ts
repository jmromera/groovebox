import type { App } from "../app";
import { BPM_MAX, BPM_MIN } from "../sequencer/tapTempo";
import { h, onPress } from "./dom";

export const ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
export const ICON_STOP = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>';

export function createTransport(app: App): HTMLElement {
  const play = h("button", {
    class: "tbtn tbtn--play",
    type: "button",
    "aria-pressed": "false",
    "aria-keyshortcuts": "Space",
    title: "Play / Stop (Espacio)",
  });
  play.innerHTML = `${ICON_PLAY}<span>Play</span>`;
  const stop = h("button", { class: "tbtn", type: "button" });
  stop.innerHTML = `${ICON_STOP}<span>Stop</span>`;
  onPress(play, () => app.play());
  onPress(stop, () => app.stop());
  app.on("transport", (running) => play.setAttribute("aria-pressed", String(running)));

  const input = h("input", {
    type: "number",
    min: BPM_MIN,
    max: BPM_MAX,
    step: 1,
    value: app.clock.bpm,
    inputmode: "numeric",
    "aria-label": "Tempo en BPM",
  });
  input.addEventListener("change", () => app.setBpm(Number(input.value)));
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") input.blur();
  });
  app.on("bpm", (bpm) => (input.value = String(bpm)));

  const minus = h("button", { class: "tbtn", type: "button", "aria-label": "Bajar tempo" }, "−");
  const plus = h("button", { class: "tbtn", type: "button", "aria-label": "Subir tempo" }, "+");
  onPress(minus, () => app.setBpm(app.clock.bpm - 1));
  onPress(plus, () => app.setBpm(app.clock.bpm + 1));

  const tap = h("button", { class: "tbtn", type: "button" }, "Tap");
  onPress(tap, () => app.tap());

  const bpm = h(
    "div",
    { class: "bpm" },
    minus,
    h("label", { class: "bpm__display" }, input, h("span", { class: "label" }, "BPM")),
    plus,
  );

  // Con Sync el tempo lo marca la canción.
  const lock = (locked: boolean) => {
    for (const el of [input, minus, plus, tap]) (el as HTMLInputElement | HTMLButtonElement).disabled = locked;
    input.step = locked ? "any" : "1";
    bpm.classList.toggle("is-locked", locked);
    bpm.title = locked ? "Sincronizado con la canción" : "";
  };
  app.on("bpmLock", lock);

  return h("div", { class: "transport" }, play, stop, bpm, tap);
}

export function createLeds(app: App): HTMLElement {
  const leds: HTMLElement[] = [];
  const groups = [0, 1, 2, 3].map(() => {
    const g = h("div", { class: "leds__group" });
    for (let i = 0; i < 4; i++) {
      const led = h("div", { class: "led" });
      leds.push(led);
      g.append(led);
    }
    return g;
  });
  let lit: HTMLElement | undefined;
  app.on("step", (pos) => {
    lit?.classList.remove("is-on");
    lit = leds[pos.stepInBar];
    lit?.classList.add("is-on");
  });
  app.on("transport", (running) => {
    if (!running) lit?.classList.remove("is-on");
  });
  return h("div", { class: "leds panel", "aria-hidden": "true" }, ...groups);
}

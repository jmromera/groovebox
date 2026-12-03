import type { App } from "../app";
import { h, onPress } from "./dom";
import { createKnob } from "./knob";
import { createMasterKnob } from "./volume";

export function createFx(app: App): HTMLElement {
  const filter = createKnob({
    label: "Filtro",
    min: -1,
    max: 1,
    value: app.filter,
    defaultValue: 0,
    step: 0.01,
    bipolar: true,
    large: true,
    color: "var(--c-led)",
    format: (v) => (Math.abs(v) < 0.04 ? "Abierto" : v < 0 ? `Graves ${Math.round(-v * 100)}` : `Agudos ${Math.round(v * 100)}`),
    onInput: (v) => app.setFilter(v),
  });
  const scale = h("div", { class: "fx__scale", "aria-hidden": "true" }, h("span", {}, "LP"), h("span", {}, "HP"));

  const reverb = createKnob({
    label: "Reverb",
    min: 0,
    max: 100,
    value: Math.round(app.reverb * 100),
    defaultValue: 18,
    step: 1,
    color: "var(--c-perc)",
    format: (v) => `${v}%`,
    onInput: (v) => app.setReverb(v / 100),
  });

  const echo = h("button", { class: "chip", type: "button", "aria-pressed": String(app.echo) }, "Eco teclado");
  onPress(echo, () => {
    const on = echo.getAttribute("aria-pressed") !== "true";
    echo.setAttribute("aria-pressed", String(on));
    app.setEcho(on);
  });

  return h(
    "section",
    { class: "fx panel", "aria-label": "Efectos" },
    h("span", { class: "label" }, "Efectos"),
    h("div", {}, filter, scale),
    h("div", { class: "fx__row" }, reverb, echo),
    h("div", { class: "fx__master" }, createMasterKnob(app)),
  );
}

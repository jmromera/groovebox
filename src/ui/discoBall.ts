import type { App } from "../app";
import { h } from "./dom";

/** Bola de discoteca que pulsa con cada tiempo (sin animación con prefers-reduced-motion). */
export function createDiscoBall(app: App): HTMLElement {
  const ball = h("div", { class: "ball", "aria-hidden": "true" });
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  app.on("beat", (beat) => {
    if (reduced.matches) return;
    ball.classList.remove("is-beat", "is-downbeat");
    void ball.offsetWidth; // reinicia la animación
    ball.classList.add(beat === 0 ? "is-downbeat" : "is-beat");
  });
  return ball;
}

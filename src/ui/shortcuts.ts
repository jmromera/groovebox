import type { App } from "../app";
import type { PerformEls } from "./perform";

// Se usa `code` (posición física) para que funcione con cualquier distribución de teclado.
const KEY_CODES = ["KeyA", "KeyS", "KeyD", "KeyF", "KeyG", "KeyH", "KeyJ", "KeyK"];
const PERC_CODES = ["KeyZ", "KeyX", "KeyC", "KeyV"];

function isButton(target: EventTarget | null): boolean {
  return target instanceof HTMLButtonElement;
}

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

/** Teclado del ordenador → teclado y percusión en directo, y atajos de transporte. */
export function bindShortcuts(app: App, els: PerformEls): void {
  window.addEventListener("keydown", (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
    // Espacio sobre un botón con foco ya lo pulsa: no tocar además el transporte.
    if (e.code === "Space" && !isButton(e.target)) {
      e.preventDefault();
      app.togglePlay();
      return;
    }
    if (e.code === "KeyR") {
      e.preventDefault();
      app.toggleRecord();
      return;
    }
    const k = KEY_CODES.indexOf(e.code);
    if (k >= 0) {
      e.preventDefault();
      els.keys[k]?.classList.add("is-down");
      app.keyDown(k);
      return;
    }
    const p = PERC_CODES.indexOf(e.code);
    if (p >= 0) {
      e.preventDefault();
      const pad = els.percs[p];
      pad?.classList.add("is-down");
      setTimeout(() => pad?.classList.remove("is-down"), 90);
      app.hitPerc(p);
    }
  });

  window.addEventListener("keyup", (e) => {
    const k = KEY_CODES.indexOf(e.code);
    if (k < 0) return;
    els.keys[k]?.classList.remove("is-down");
    app.keyUp(k);
  });

  // Si la ventana pierde el foco, no dejes notas colgadas.
  const releaseAll = () => {
    els.keys.forEach((k) => k.classList.remove("is-down"));
    app.releaseAllKeys();
  };
  window.addEventListener("blur", releaseAll);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) releaseAll();
  });
}

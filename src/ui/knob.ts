import { h } from "./dom";

export interface KnobOptions {
  label: string;
  /** Nombre accesible, si la etiqueta visible es ambigua (p. ej. "Vol"). */
  ariaLabel?: string;
  min: number;
  max: number;
  value: number;
  /** Valor al hacer doble clic (por defecto, el inicial). */
  defaultValue?: number;
  step?: number;
  /** El arco se dibuja desde el centro (p. ej. el filtro DJ). */
  bipolar?: boolean;
  large?: boolean;
  color?: string;
  format?: (v: number) => string;
  onInput: (v: number) => void;
}

const SWEEP = 270;
const DRAG_PX = 160;

/** Knob rotatorio: arrastre vertical u horizontal, rueda, flechas del teclado, doble clic para resetear. */
export function createKnob(opts: KnobOptions): HTMLElement {
  const { min, max, label } = opts;
  const step = opts.step ?? (max - min) / 100;
  const def = opts.defaultValue ?? opts.value;
  const format = opts.format ?? ((v: number) => v.toFixed(0));

  const valueEl = h("span", { class: "knob__value" });
  const pointer = h("div", { class: "knob__pointer" });
  const dial = h("div", { class: "knob__dial" }, pointer);
  const el = h(
    "div",
    {
      class: `knob${opts.large ? " knob--lg" : ""}`,
      role: "slider",
      tabindex: 0,
      "aria-label": opts.ariaLabel ?? label,
      "aria-valuemin": min,
      "aria-valuemax": max,
    },
    dial,
    h("span", { class: "label" }, label),
    valueEl,
  );
  if (opts.color) el.style.setProperty("--c", opts.color);

  let value = opts.value;

  const render = () => {
    const t = (value - min) / (max - min);
    const angle = t * SWEEP;
    const center = SWEEP / 2;
    const [s, e] = opts.bipolar ? [Math.min(center, angle), Math.max(center, angle)] : [0, angle];
    dial.style.setProperty("--s", `${s}deg`);
    dial.style.setProperty("--e", `${e}deg`);
    pointer.style.setProperty("--r", `${angle - center}deg`);
    valueEl.textContent = format(value);
    el.setAttribute("aria-valuenow", String(value));
    el.setAttribute("aria-valuetext", format(value));
  };

  const set = (v: number) => {
    const snapped = Math.round(Math.min(max, Math.max(min, v)) / step) * step;
    if (snapped === value) return;
    value = snapped;
    render();
    opts.onInput(value);
  };

  // Arrastre vertical (ratón y táctil).
  let drag: { x: number; y: number; v: number } | null = null;
  el.addEventListener("pointerdown", (e) => {
    el.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, v: value };
    el.focus();
    e.preventDefault();
  });
  el.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const fine = e.shiftKey ? 0.25 : 1;
    // Arriba o derecha sube; abajo o izquierda baja.
    const delta = drag.y - e.clientY + (e.clientX - drag.x);
    set(drag.v + (delta / DRAG_PX) * (max - min) * fine);
  });
  const end = () => (drag = null);
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);
  el.addEventListener("dblclick", () => set(def));
  el.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      set(value + (e.deltaY < 0 ? step : -step) * 2);
    },
    { passive: false },
  );
  el.addEventListener("keydown", (e) => {
    const big = (max - min) / 10;
    const moves: Record<string, number> = {
      ArrowUp: value + step,
      ArrowRight: value + step,
      ArrowDown: value - step,
      ArrowLeft: value - step,
      PageUp: value + big,
      PageDown: value - big,
      Home: min,
      End: max,
    };
    const next = moves[e.key];
    if (next === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    set(next);
  });

  render();
  return el;
}

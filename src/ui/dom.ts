/** Helper mínimo para crear elementos. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number | boolean> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false) continue;
    if (k === "class") el.className = String(v);
    else el.setAttribute(k, v === true ? "" : String(v));
  }
  el.append(...children);
  return el;
}

/**
 * Registra una acción en pointerdown (menor latencia que click).
 * También responde a Enter/Espacio cuando el elemento tiene el foco.
 */
export function onPress(el: HTMLElement, action: () => void): void {
  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    action();
  });
  el.addEventListener("click", (e) => {
    if (e.detail === 0) action(); // click generado por teclado
  });
}

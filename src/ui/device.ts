import type { App } from "../app";
import { createDiscoBall } from "./discoBall";
import { h } from "./dom";
import { createFx } from "./fx";
import { createPerform } from "./perform";
import { createRows } from "./rows";
import { bindShortcuts } from "./shortcuts";
import { createSong } from "./song";
import { createLeds, createTransport } from "./transport";

function brand(app: App): HTMLElement {
  const title = h("h1", {}, "Groovebox", h("span", {}, "La menor · Am F C G"));
  return h("div", { class: "brand" }, createDiscoBall(app), title);
}

/** Monta el aparato completo. */
export function mountDevice(root: HTMLElement, app: App): void {
  const perform = createPerform(app);
  const device = h(
    "main",
    { class: "device" },
    h("header", { class: "top" }, brand(app), createTransport(app)),
    createLeds(app),
    h("div", { class: "main" }, createRows(app), createFx(app)),
    perform.el,
    createSong(app),
  );
  root.replaceChildren(device);
  bindShortcuts(app, perform);
}

import type { App } from "../app";
import type { RowId } from "../patterns/types";
import { ROW_IDS } from "../patterns/types";
import type { RowState } from "../sequencer/quantize";
import { h, onPress } from "./dom";
import { createVolumeKnob } from "./volume";

const ROW_NAMES: Record<RowId, string> = {
  drums: "Batería",
  bass: "Bajo",
  chords: "Acordes",
  melody: "Melodía",
};

type PadState = "idle" | "pending" | "active" | "stopping";

function padState(row: RowState, pad: number): PadState {
  if (row.active === pad) return row.pending === null ? "active" : "stopping";
  if (row.pending === pad) return "pending";
  return "idle";
}

const STATE_TEXT: Record<PadState, string> = {
  idle: "",
  pending: " (entra en el siguiente compás)",
  active: " (sonando)",
  stopping: " (se para en el siguiente compás)",
};

export function createRows(app: App): HTMLElement {
  const padEls: Record<RowId, HTMLButtonElement[]> = { drums: [], bass: [], chords: [], melody: [] };

  const rows = ROW_IDS.map((id) => {
    const names = app.patterns[id].map((p) => p.name);
    const pads = names.map((name, i) => {
      const pad = h("button", { class: "pad", type: "button", "data-state": "idle" }, name);
      pad.dataset.name = `${ROW_NAMES[id]}: ${name}`;
      onPress(pad, () => app.pressPad(id, i));
      padEls[id].push(pad);
      return pad;
    });

    const vol = createVolumeKnob(app, id, `var(--c-${id})`);

    const mute = h("button", { class: "chip", type: "button", "aria-pressed": String(app.isRowMuted(id)) }, "Mute");
    mute.setAttribute("aria-label", `Silenciar ${ROW_NAMES[id]}`);
    onPress(mute, () => {
      const on = mute.getAttribute("aria-pressed") !== "true";
      mute.setAttribute("aria-pressed", String(on));
      app.setRowMute(id, on);
    });

    return h(
      "section",
      { class: "row panel", "data-row": id, "aria-label": ROW_NAMES[id] },
      h("div", { class: "row__name" }, ROW_NAMES[id]),
      h("div", { class: "row__pads" }, ...pads),
      h("div", { class: "row__mix" }, vol, mute),
    );
  });

  const render = (state: Record<RowId, RowState>) => {
    for (const id of ROW_IDS) {
      padEls[id].forEach((pad, i) => {
        const s = padState(state[id], i);
        if (pad.dataset.state !== s) pad.dataset.state = s;
        pad.setAttribute("aria-label", `${pad.dataset.name}${STATE_TEXT[s]}`);
      });
    }
  };
  app.on("rows", render);
  render(app.getRows());

  return h("div", { class: "rows" }, ...rows);
}

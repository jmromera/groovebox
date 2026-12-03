import type { App } from "../app";
import type { SongState } from "../song/song";
import { formatTime, SONG_BPM_MAX, SONG_BPM_MIN } from "../song/songTime";
import { h, onPress } from "./dom";
import { createKnob } from "./knob";
import { ICON_PLAY } from "./transport";
import { createVolumeKnob } from "./volume";

const ICON_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
const SEEK_KEY_S = 5;

const btn = (label: string, attrs: Record<string, string> = {}) =>
  h("button", { class: "chip", type: "button", ...attrs }, label);

/** Panel del modo canción (spec fase2-modo-cancion). */
export function createSong(app: App): HTMLElement {
  const song = app.song;

  // ── Cargar ───────────────────────────────────────────────────────────
  const file = h("input", { type: "file", accept: "audio/*", hidden: true });
  const load = btn("Cargar canción…");
  onPress(load, () => file.click());
  file.addEventListener("change", () => {
    const f = file.files?.[0];
    if (f) void song.load(f);
    file.value = "";
  });
  const name = h("span", { class: "song__name" });
  const message = h("p", { class: "song__msg", role: "status" });

  // ── Reproducir y posición ────────────────────────────────────────────
  const play = h("button", { class: "tbtn song__play", type: "button", "aria-pressed": "false" });
  onPress(play, () => song.togglePlay());
  const now = h("span", { class: "song__time" }, "0:00");
  const total = h("span", { class: "song__time" }, "0:00");
  const fill = h("div", { class: "song__fill" });
  const region = h("div", { class: "song__region" });
  const markA = h("div", { class: "song__mark", "data-mark": "A" });
  const markB = h("div", { class: "song__mark", "data-mark": "B" });
  const bar = h(
    "div",
    { class: "song__bar", role: "slider", tabindex: 0, "aria-label": "Posición de la canción", "aria-valuemin": 0 },
    region,
    fill,
    markA,
    markB,
  );
  const seekAt = (clientX: number) => {
    const r = bar.getBoundingClientRect();
    song.seek(((clientX - r.left) / r.width) * song.state.duration);
    renderPosition();
  };
  let dragging = false;
  bar.addEventListener("pointerdown", (e) => {
    if (song.state.status !== "ready") return;
    dragging = true;
    bar.setPointerCapture(e.pointerId);
    seekAt(e.clientX);
  });
  bar.addEventListener("pointermove", (e) => {
    if (dragging) seekAt(e.clientX);
  });
  const endDrag = () => (dragging = false);
  bar.addEventListener("pointerup", endDrag);
  bar.addEventListener("pointercancel", endDrag);
  bar.addEventListener("keydown", (e) => {
    const d = { ArrowRight: SEEK_KEY_S, ArrowUp: SEEK_KEY_S, ArrowLeft: -SEEK_KEY_S, ArrowDown: -SEEK_KEY_S }[e.key];
    if (d === undefined || song.state.status !== "ready") return;
    e.preventDefault();
    e.stopPropagation();
    song.seek(song.position + d);
    renderPosition();
  });

  const pct = (t: number) => `${(100 * t) / (song.state.duration || 1)}%`;
  function renderPosition(): void {
    const t = song.position;
    fill.style.width = pct(t);
    now.textContent = formatTime(t);
    bar.setAttribute("aria-valuenow", String(Math.round(t)));
    bar.setAttribute("aria-valuetext", formatTime(t));
  }

  // ── Knobs ────────────────────────────────────────────────────────────
  const rate = createKnob({
    label: "Vel",
    ariaLabel: "Velocidad de la canción",
    min: 50,
    max: 150,
    value: Math.round(song.state.rate * 100),
    defaultValue: 100,
    step: 1,
    color: "var(--c-led)",
    format: (v) => `${v}%`,
    onInput: (v) => song.setRate(v / 100),
  });
  const pitch = createKnob({
    label: "Tono",
    ariaLabel: "Tono de la canción en semitonos",
    min: -12,
    max: 12,
    value: song.state.semitones,
    defaultValue: 0,
    step: 1,
    bipolar: true,
    color: "var(--c-melody)",
    format: (v) => (v === 0 ? "0" : `${v > 0 ? "+" : "−"}${Math.abs(v)} st`),
    onInput: (v) => song.setSemitones(v),
  });
  const filter = createKnob({
    label: "Filtro",
    ariaLabel: "Filtro de la canción",
    min: -1,
    max: 1,
    value: song.state.filter,
    defaultValue: 0,
    step: 0.01,
    bipolar: true,
    color: "var(--c-chords)",
    format: (v) => (Math.abs(v) < 0.04 ? "Abierto" : v < 0 ? `LP ${Math.round(-v * 100)}` : `HP ${Math.round(v * 100)}`),
    onInput: (v) => song.setFilter(v),
  });
  const vocal = createKnob({
    label: "Quitar voz",
    min: 0,
    max: 100,
    value: Math.round(song.state.vocal * 100),
    defaultValue: 0,
    step: 1,
    color: "var(--c-drums)",
    format: (v) => `${v}%`,
    onInput: (v) => song.setVocal(v / 100),
  });
  const vol = createVolumeKnob(app, "song", "var(--c-perc)");

  // ── BPM ──────────────────────────────────────────────────────────────
  const bpm = h("input", {
    type: "number",
    min: SONG_BPM_MIN,
    max: SONG_BPM_MAX,
    step: "any",
    inputmode: "decimal",
    "aria-label": "BPM de la canción",
  });
  bpm.addEventListener("change", () => song.setBpm(Number(bpm.value)));
  bpm.addEventListener("keydown", (e) => {
    if (e.key === "Enter") bpm.blur();
  });
  const bpmHint = h("span", { class: "label" }, "BPM");
  const dbl = btn("×2", { "aria-label": "Doble de BPM" });
  const half = btn("÷2", { "aria-label": "Mitad de BPM" });
  const tap = btn("Tap", { "aria-label": "Marcar el BPM de la canción a golpes" });
  onPress(dbl, () => song.doubleBpm());
  onPress(half, () => song.halveBpm());
  onPress(tap, () => song.tap());
  const nudges = [
    btn("◀◀", { "aria-label": "Primer tiempo un tiempo antes", title: "−1 tiempo" }),
    btn("◀", { "aria-label": "Primer tiempo 10 ms antes", title: "−10 ms" }),
    btn("▶", { "aria-label": "Primer tiempo 10 ms después", title: "+10 ms" }),
    btn("▶▶", { "aria-label": "Primer tiempo un tiempo después", title: "+1 tiempo" }),
  ];
  const moves: [number, number][] = [
    [-1, 0],
    [0, -1],
    [0, 1],
    [1, 0],
  ];
  nudges.forEach((b, i) => onPress(b, () => song.nudge(...moves[i]!)));
  const sync = btn("Sync", { "aria-pressed": "false", title: "La mesa sigue el tempo de la canción" });
  onPress(sync, () => song.toggleSync());
  const syncInfo = h("span", { class: "song__sync" });

  // ── Bucle A-B ────────────────────────────────────────────────────────
  const a = btn("A", { "aria-label": "Marcar inicio del bucle" });
  const b = btn("B", { "aria-label": "Marcar final del bucle" });
  const loop = btn("Bucle", { "aria-pressed": "false" });
  onPress(a, () => song.setA());
  onPress(b, () => song.setB());
  onPress(loop, () => song.toggleLoop());

  const controls = [play, dbl, half, tap, ...nudges, sync, a, b, loop, bpm] as (HTMLButtonElement | HTMLInputElement)[];

  // ── Render ───────────────────────────────────────────────────────────
  function render(s: SongState): void {
    const ready = s.status === "ready";
    el.classList.toggle("is-empty", !ready);
    el.classList.toggle("is-loading", s.status === "loading");
    for (const c of controls) c.disabled = !ready;
    loop.disabled = !ready || s.a === null || s.b === null;
    // Sync se puede quitar aunque no haya canción.
    sync.disabled = !ready && !s.synced;
    name.textContent = s.status === "loading" ? `Cargando «${s.name}»…` : s.status === "ready" ? s.name : "Sin canción";
    message.textContent = s.message ?? "";
    message.classList.toggle("is-error", !!s.message && !s.mono);
    total.textContent = formatTime(s.duration);
    play.innerHTML = `${s.playing ? ICON_PAUSE : ICON_PLAY}<span>${s.playing ? "Pausa" : "Play"}</span>`;
    play.setAttribute("aria-pressed", String(s.playing));
    bar.setAttribute("aria-valuemax", String(Math.round(s.duration)));
    if (document.activeElement !== bpm) bpm.value = String(s.bpm);
    bpmHint.textContent = s.bpmEstimated ? "BPM (estimado)" : "BPM";
    sync.setAttribute("aria-pressed", String(s.synced));
    syncInfo.textContent =
      s.syncFactor === 1 ? `Mesa a ${s.syncBpm}` : `Mesa a ${s.syncBpm} (${s.syncFactor > 1 ? "×" : "÷"}${s.syncFactor > 1 ? s.syncFactor : 1 / s.syncFactor})`;
    vocal.classList.toggle("is-disabled", s.mono);
    vocal.setAttribute("aria-disabled", String(s.mono));
    loop.setAttribute("aria-pressed", String(s.loopOn));
    markA.hidden = s.a === null;
    markB.hidden = s.b === null;
    if (s.a !== null) markA.style.left = pct(s.a);
    if (s.b !== null) markB.style.left = pct(s.b);
    region.hidden = !(s.loopOn && s.a !== null && s.b !== null);
    if (s.a !== null && s.b !== null) {
      region.style.left = pct(s.a);
      region.style.width = pct(s.b - s.a);
    }
    renderPosition();
    if (s.playing) startTicker();
  }

  let ticking = false;
  function startTicker(): void {
    if (ticking) return;
    ticking = true;
    const frame = () => {
      renderPosition();
      if (song.state.playing) requestAnimationFrame(frame);
      else ticking = false;
    };
    requestAnimationFrame(frame);
  }

  // ── Montaje ──────────────────────────────────────────────────────────
  const el = h(
    "section",
    { class: "song panel", "aria-label": "Canción" },
    h("div", { class: "song__head" }, h("span", { class: "label" }, "Canción"), name, load, file),
    message,
    h("div", { class: "song__transport" }, play, now, bar, total),
    h(
      "div",
      { class: "song__controls" },
      h("div", { class: "song__knobs" }, rate, pitch, filter, vocal, vol),
      h(
        "div",
        { class: "song__group" },
        h("label", { class: "song__bpm" }, bpm, bpmHint),
        dbl,
        half,
        tap,
        h("div", { class: "song__nudge", role: "group", "aria-label": "Mover el primer tiempo" }, ...nudges),
      ),
      h("div", { class: "song__group" }, sync, syncInfo),
      h("div", { class: "song__group", role: "group", "aria-label": "Bucle A-B" }, a, b, loop),
    ),
  );

  // Arrastrar un archivo al panel.
  el.addEventListener("dragover", (e) => {
    e.preventDefault();
    el.classList.add("is-drop");
  });
  el.addEventListener("dragleave", () => el.classList.remove("is-drop"));
  el.addEventListener("drop", (e) => {
    e.preventDefault();
    el.classList.remove("is-drop");
    const f = e.dataTransfer?.files[0];
    if (f) void song.load(f);
  });

  song.on("state", render);
  render(song.state);
  return el;
}

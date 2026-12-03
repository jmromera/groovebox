import { describe, expect, it } from "vitest";
import { parseSession, serializeSession, SESSION_VERSION, type Session } from "../src/session/session";

const base: Session = {
  bpm: 100,
  rows: {
    drums: { active: null, volume: 0, muted: false },
    bass: { active: null, volume: -2, muted: false },
    chords: { active: null, volume: -3, muted: false },
    melody: { active: null, volume: -4, muted: false },
  },
  keysVolume: -2,
  percVolume: 0,
  masterVolume: 0,
  filter: 0,
  reverb: 0.18,
  echo: false,
  loop: null,
};

const custom: Session = {
  bpm: 124,
  rows: {
    drums: { active: 1, volume: 3, muted: false },
    bass: { active: 0, volume: -Infinity, muted: false },
    chords: { active: null, volume: -10, muted: true },
    melody: { active: 3, volume: -4, muted: false },
  },
  keysVolume: -Infinity,
  percVolume: 2.5,
  masterVolume: -6,
  filter: -0.4,
  reverb: 0.5,
  echo: true,
  loop: {
    anchor: 16,
    events: [
      { idx: 0, event: { kind: "perc", voice: "kick" }, dur: 1 },
      { idx: 6, event: { kind: "key", note: "E5" }, dur: 3 },
    ],
  },
};

const withData = (patch: Record<string, unknown>) =>
  JSON.stringify({ ...JSON.parse(serializeSession(custom)), ...patch });

describe("serializeSession / parseSession", () => {
  it("ida y vuelta conserva el estado, incluido el silencio (CA1)", () => {
    expect(parseSession(serializeSession(custom), base)).toEqual(custom);
    expect(parseSession(serializeSession(base), custom)).toEqual(base);
  });

  it("devuelve null con JSON inválido, otra versión o algo que no es un objeto (CA2)", () => {
    expect(parseSession(null, base)).toBeNull();
    expect(parseSession("", base)).toBeNull();
    expect(parseSession("{no es json", base)).toBeNull();
    expect(parseSession("[1,2,3]", base)).toBeNull();
    expect(parseSession("42", base)).toBeNull();
    expect(parseSession(withData({ version: SESSION_VERSION + 1 }), base)).toBeNull();
    expect(parseSession(withData({ version: undefined }), base)).toBeNull();
  });

  it("ajusta los valores fuera de rango (CA3)", () => {
    const s = parseSession(
      withData({
        bpm: 999,
        filter: -7,
        reverb: 3,
        keysVolume: 40,
        percVolume: -99,
        rows: { drums: { active: 9, volume: 12, muted: false } },
      }),
      base,
    )!;
    expect(s.bpm).toBe(180);
    expect(s.filter).toBe(-1);
    expect(s.reverb).toBe(1);
    expect(s.keysVolume).toBe(6);
    expect(s.percVolume).toBe(-Infinity);
    expect(s.rows.drums).toEqual({ active: 3, volume: 6, muted: false });
  });

  it("lo que falta o está dañado toma el valor por defecto", () => {
    const s = parseSession(
      JSON.stringify({ version: SESSION_VERSION, bpm: "rápido", echo: "sí", rows: { bass: "x" } }),
      base,
    )!;
    expect(s.bpm).toBe(100);
    expect(s.echo).toBe(false);
    expect(s.rows.bass).toEqual(base.rows.bass);
    expect(s.loop).toBeNull();
  });

  it("descarta los eventos de loop inválidos y conserva los buenos (CA3)", () => {
    const s = parseSession(
      withData({
        loop: {
          anchor: 0,
          events: [
            { idx: 2, event: { kind: "key", note: "A5" }, dur: 2 },
            { idx: 40, event: { kind: "key", note: "A5" }, dur: 1 }, // índice fuera del loop
            { idx: 1.5, event: { kind: "perc", voice: "kick" }, dur: 1 }, // índice no entero
            { idx: 3, event: { kind: "key", note: "F#5" }, dur: 1 }, // nota que no está en el teclado
            { idx: 4, event: { kind: "perc", voice: "gong" }, dur: 1 }, // voz desconocida
            { idx: 5, event: { kind: "perc", voice: "clap" }, dur: 99 }, // duración ajustada
            "basura",
          ],
        },
      }),
      base,
    )!;
    expect(s.loop).toEqual({
      anchor: 0,
      events: [
        { idx: 2, event: { kind: "key", note: "A5" }, dur: 2 },
        { idx: 5, event: { kind: "perc", voice: "clap" }, dur: 32 },
      ],
    });
  });

  it("un loop sin eventos válidos se lee como sin loop", () => {
    const s = parseSession(withData({ loop: { anchor: 0, events: [{ idx: 99 }] } }), base)!;
    expect(s.loop).toBeNull();
  });
});

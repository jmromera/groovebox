import { describe, expect, it } from "vitest";
import { applyPending, EMPTY_ROW, onStep, pressPad } from "../src/sequencer/quantize";

describe("pressPad con el transporte en marcha", () => {
  it("deja el cambio pendiente sin aplicarlo", () => {
    const s = pressPad(EMPTY_ROW, 2, true);
    expect(s).toEqual({ active: null, pending: 2 });
  });

  it("pulsar el pad activo programa stop (CA3)", () => {
    const s = pressPad({ active: 1, pending: null }, 1, true);
    expect(s).toEqual({ active: 1, pending: "stop" });
    expect(applyPending(s)).toEqual({ active: null, pending: null });
  });

  it("repetir la pulsación pendiente la cancela", () => {
    const s = pressPad(pressPad(EMPTY_ROW, 3, true), 3, true);
    expect(s).toEqual({ active: null, pending: null });
  });

  it("la última pulsación sustituye a la pendiente", () => {
    const s = pressPad(pressPad({ active: 0, pending: null }, 1, true), 2, true);
    expect(s).toEqual({ active: 0, pending: 2 });
  });
});

describe("pressPad con el transporte parado (D1)", () => {
  it("aplica el cambio al momento", () => {
    expect(pressPad(EMPTY_ROW, 2, false)).toEqual({ active: 2, pending: null });
    expect(pressPad({ active: 2, pending: null }, 2, false)).toEqual({ active: null, pending: null });
    expect(pressPad({ active: 0, pending: 3 }, 1, false)).toEqual({ active: 1, pending: null });
  });
});

describe("onStep (CA3)", () => {
  it("solo aplica el pendiente en el primer paso del compás", () => {
    const s = { active: 0, pending: 1 } as const;
    for (let i = 1; i < 16; i++) expect(onStep(s, i)).toBe(s);
    expect(onStep(s, 0)).toEqual({ active: 1, pending: null });
  });

  it("sin pendiente no cambia nada", () => {
    const s = { active: 2, pending: null };
    expect(onStep(s, 0)).toBe(s);
  });
});

import { describe, expect, it } from "vitest";
import { djFilterFreqs, FILTER_OPEN_HP, FILTER_OPEN_LP } from "../src/audio/djFilter";

describe("djFilterFreqs", () => {
  it("en el centro no filtra", () => {
    expect(djFilterFreqs(0)).toEqual({ lp: FILTER_OPEN_LP, hp: FILTER_OPEN_HP });
    expect(djFilterFreqs(0.02)).toEqual({ lp: FILTER_OPEN_LP, hp: FILTER_OPEN_HP });
  });

  it("a la izquierda baja el paso bajo de forma monótona", () => {
    const a = djFilterFreqs(-0.3).lp;
    const b = djFilterFreqs(-0.7).lp;
    const c = djFilterFreqs(-1).lp;
    expect(a).toBeGreaterThan(b);
    expect(b).toBeGreaterThan(c);
    expect(c).toBeCloseTo(150);
    expect(djFilterFreqs(-1).hp).toBe(FILTER_OPEN_HP);
  });

  it("a la derecha sube el paso alto", () => {
    expect(djFilterFreqs(0.5).hp).toBeGreaterThan(FILTER_OPEN_HP);
    expect(djFilterFreqs(1).hp).toBeCloseTo(6000);
    expect(djFilterFreqs(1).lp).toBe(FILTER_OPEN_LP);
  });
});

import { describe, expect, it } from "vitest";
import { compensateStep, outputLatencySeconds } from "../src/sequencer/latency";

describe("outputLatencySeconds (CA1)", () => {
  it("suma la latencia de salida y la base", () => {
    expect(outputLatencySeconds(0.02, 0.01)).toBeCloseTo(0.03);
  });

  it("trata como 0 lo ausente, negativo o no numérico", () => {
    expect(outputLatencySeconds()).toBe(0);
    expect(outputLatencySeconds(undefined, 0.01)).toBeCloseTo(0.01);
    expect(outputLatencySeconds(-1, NaN)).toBe(0);
    expect(outputLatencySeconds(Infinity, 0.005)).toBeCloseTo(0.005);
  });

  it("limita el total a 0,5 s", () => {
    expect(outputLatencySeconds(0.4, 0.3)).toBe(0.5);
  });
});

describe("compensateStep (CA2)", () => {
  const stepAt100Bpm = 60 / 100 / 4; // 0,15 s

  it("con 0,2 s a 100 BPM, una nota tocada en 10,4 cae en el paso 9", () => {
    const s = compensateStep(10.4, 0.2, stepAt100Bpm);
    expect(s).toBeCloseTo(9.0667, 3);
    expect(Math.round(s)).toBe(9);
  });

  it("sin latencia no cambia nada", () => {
    expect(compensateStep(10.4, 0, stepAt100Bpm)).toBe(10.4);
  });

  it("ignora una duración de paso no válida", () => {
    expect(compensateStep(10.4, 0.2, 0)).toBe(10.4);
  });
});

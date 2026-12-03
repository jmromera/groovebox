import { describe, expect, it } from "vitest";
import { mod, nextBarStart, stepFromTicks, stepPosition } from "../src/sequencer/steps";

const PPQ = 192;

describe("stepFromTicks", () => {
  it("convierte ticks en semicorcheas", () => {
    expect(stepFromTicks(0, PPQ)).toBe(0);
    expect(stepFromTicks(48, PPQ)).toBe(1);
    expect(stepFromTicks(192 * 4, PPQ)).toBe(16);
  });

  it("redondea el error de coma flotante en vez de truncar", () => {
    expect(stepFromTicks(191.9999, PPQ)).toBe(4);
    expect(stepFromTicks(192.0001, PPQ)).toBe(4);
    expect(stepFromTicks(47.99999, PPQ)).toBe(1);
  });
});

describe("stepPosition", () => {
  it("deriva compás, acorde y paso dentro del compás", () => {
    expect(stepPosition(0)).toEqual({ step: 0, bar: 0, stepInBar: 0, chordIdx: 0, cycleStep: 0 });
    expect(stepPosition(17)).toMatchObject({ bar: 1, stepInBar: 1, chordIdx: 1, cycleStep: 17 });
    expect(stepPosition(63)).toMatchObject({ bar: 3, stepInBar: 15, chordIdx: 3, cycleStep: 63 });
  });

  it("vuelve al primer acorde cada 4 compases", () => {
    expect(stepPosition(64)).toMatchObject({ bar: 4, stepInBar: 0, chordIdx: 0, cycleStep: 0 });
    expect(stepPosition(64 * 3 + 35)).toMatchObject({ chordIdx: 2, stepInBar: 3, cycleStep: 35 });
  });
});

describe("mod", () => {
  it("es siempre no negativo", () => {
    expect(mod(-1, 32)).toBe(31);
    expect(mod(33, 32)).toBe(1);
    expect(mod(-32, 32)).toBe(0);
  });
});

describe("nextBarStart", () => {
  it("devuelve el siguiente inicio de compás", () => {
    expect(nextBarStart(0)).toBe(0);
    expect(nextBarStart(0.5)).toBe(16);
    expect(nextBarStart(15.2)).toBe(16);
    expect(nextBarStart(16.5)).toBe(32);
  });

  it("tolera errores mínimos alrededor del límite", () => {
    expect(nextBarStart(16.0000001)).toBe(16);
    expect(nextBarStart(15.9999999)).toBe(16);
  });
});

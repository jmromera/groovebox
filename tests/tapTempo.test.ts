import { describe, expect, it } from "vitest";
import { clampBpm, TapTempo } from "../src/sequencer/tapTempo";

describe("TapTempo", () => {
  it("necesita al menos dos toques", () => {
    const t = new TapTempo();
    expect(t.tap(0)).toBeNull();
  });

  it("calcula la media de los intervalos", () => {
    const t = new TapTempo();
    t.tap(0);
    expect(t.tap(500)).toBe(120);
    t.tap(1000);
    expect(t.tap(1540)).toBe(117); // media 513,3 ms → 116,9 → 117
  });

  it("limita el resultado a 60–180", () => {
    const t = new TapTempo();
    t.tap(0);
    expect(t.tap(100)).toBe(180);
    const s = new TapTempo();
    s.tap(0);
    expect(s.tap(1900)).toBe(60);
  });

  it("se reinicia tras 2 s sin toques", () => {
    const t = new TapTempo();
    t.tap(0);
    t.tap(500);
    expect(t.tap(3000)).toBeNull();
    expect(t.tap(3400)).toBe(150);
  });
});

describe("clampBpm", () => {
  it("limita y redondea", () => {
    expect(clampBpm(59)).toBe(60);
    expect(clampBpm(200)).toBe(180);
    expect(clampBpm(99.6)).toBe(100);
    expect(clampBpm(NaN)).toBe(100);
  });
});

import { describe, expect, it } from "vitest";
import { TapTempo } from "../src/sequencer/tapTempo";
import {
  barStartAtOrBefore,
  beatToPosition,
  clampSongBpm,
  doubleBpm,
  formatTime,
  halveBpm,
  isEffectivelyMono,
  nearestBarStart,
  normalizeFirstBeat,
  outputToSongSeconds,
  songToOutputSeconds,
  MIN_LOOP_S,
  normalizeLoop,
  positionToBeat,
  snapToBeat,
  syncedBpm,
} from "../src/song/songTime";

describe("beats (CA1)", () => {
  it("convierte posición ↔ beat con BPM y primer tiempo", () => {
    expect(positionToBeat(0.5, 120, 0.5)).toBe(0);
    expect(positionToBeat(2.5, 120, 0.5)).toBe(4);
    expect(beatToPosition(4, 120, 0.5)).toBe(2.5);
    expect(beatToPosition(-1, 120, 0.5)).toBe(0);
  });

  it("ajusta al beat más cercano", () => {
    expect(snapToBeat(1.2, 120, 0)).toBe(1); // beats cada 0,5 s
    expect(snapToBeat(1.3, 120, 0)).toBe(1.5);
    expect(snapToBeat(1.3, 120, 0.1)).toBeCloseTo(1.1);
  });

  it("encuentra el inicio del compás en o antes de una posición", () => {
    // 120 BPM, primer tiempo 0,5 → compases cada 2 s: 0,5 · 2,5 · 4,5…
    expect(barStartAtOrBefore(0, 120, 0.5)).toBe(0.5);
    expect(barStartAtOrBefore(0.5, 120, 0.5)).toBe(0.5);
    expect(barStartAtOrBefore(3.9, 120, 0.5)).toBe(2.5);
    expect(barStartAtOrBefore(4.5, 120, 0.5)).toBe(4.5);
  });
});

describe("velocidad (CA1)", () => {
  it("convierte segundos de canción ↔ segundos oídos", () => {
    expect(songToOutputSeconds(3, 0.75)).toBe(4);
    expect(outputToSongSeconds(4, 0.75)).toBe(3);
    expect(songToOutputSeconds(3, 1.5)).toBe(2);
  });

  it("un beat a 120 BPM y velocidad 0,75 dura lo que un beat de la mesa a 90 BPM", () => {
    const heard = songToOutputSeconds(beatToPosition(1, 120, 0), 0.75);
    expect(heard).toBeCloseTo(60 / syncedBpm(120, 0.75).bpm);
  });

  it("el compás más cercano redondea hacia delante o hacia atrás", () => {
    // Compases cada 2 s desde 0,5.
    expect(nearestBarStart(3.4, 120, 0.5)).toBe(2.5);
    expect(nearestBarStart(3.6, 120, 0.5)).toBe(4.5);
    expect(nearestBarStart(0.1, 120, 0.5)).toBe(0.5);
  });

  it("normaliza el primer tiempo al primer beat de la canción", () => {
    expect(normalizeFirstBeat(30.25, 120)).toBeCloseTo(0.25);
    expect(normalizeFirstBeat(-0.1, 120)).toBeCloseTo(0.4);
  });
});

describe("normalizeLoop (CA1)", () => {
  it("deja igual un tramo correcto", () => {
    expect(normalizeLoop(1, 3, 10)).toEqual({ start: 1, end: 3 });
  });

  it("intercambia A y B si B va antes", () => {
    expect(normalizeLoop(5, 2, 10)).toEqual({ start: 2, end: 5 });
  });

  it("garantiza el tramo mínimo, también al final de la canción", () => {
    expect(normalizeLoop(2, 2.01, 10)).toEqual({ start: 2, end: 2 + MIN_LOOP_S });
    const end = normalizeLoop(9.99, 10, 10)!;
    expect(end.end).toBe(10);
    expect(end.start).toBeCloseTo(9.9);
  });

  it("limita el tramo a la canción", () => {
    expect(normalizeLoop(-3, 12, 10)).toEqual({ start: 0, end: 10 });
  });

  it("devuelve null si la canción es más corta que el tramo mínimo", () => {
    expect(normalizeLoop(0, 0.05, 0.05)).toBeNull();
  });
});

describe("syncedBpm (CA2)", () => {
  it("multiplica el BPM de la canción por la velocidad", () => {
    expect(syncedBpm(120, 1)).toEqual({ bpm: 120, factor: 1 });
    expect(syncedBpm(120, 0.9)).toEqual({ bpm: 108, factor: 1 });
    expect(syncedBpm(100, 1.25)).toEqual({ bpm: 125, factor: 1 });
  });

  it("lleva el resultado al rango 60–180 con ×2 o ÷2", () => {
    expect(syncedBpm(85, 0.5)).toEqual({ bpm: 85, factor: 2 }); // 42,5 → 85
    expect(syncedBpm(174, 1.5)).toEqual({ bpm: 130.5, factor: 0.5 }); // 261 → 130,5
  });

  it("sobrevive a valores absurdos", () => {
    expect(syncedBpm(0, 1)).toEqual({ bpm: 100, factor: 1 });
    expect(syncedBpm(NaN, 1)).toEqual({ bpm: 100, factor: 1 });
  });
});

describe("corrección del BPM de la canción (CA3)", () => {
  it("×2 y ÷2 solo si caben en 40–240", () => {
    expect(doubleBpm(85)).toBe(170);
    expect(doubleBpm(130)).toBe(130);
    expect(halveBpm(170)).toBe(85);
    expect(halveBpm(70)).toBe(70);
  });

  it("escribir un número lo ajusta al rango con dos decimales", () => {
    expect(clampSongBpm(500)).toBe(240);
    expect(clampSongBpm(10)).toBe(40);
    expect(clampSongBpm(123.456)).toBe(123.46);
    expect(clampSongBpm(NaN)).toBe(120);
  });

  it("el Tap reutiliza el tap tempo con el rango de la canción", () => {
    const tap = new TapTempo(2000, 5, clampSongBpm);
    tap.tap(0);
    expect(tap.tap(1500)).toBe(40);
    const fast = new TapTempo(2000, 5, clampSongBpm);
    fast.tap(0);
    expect(fast.tap(300)).toBe(200); // fuera del rango de la mesa, válido en la canción
  });
});

describe("formatTime", () => {
  it("muestra m:ss", () => {
    expect(formatTime(0)).toBe("0:00");
    expect(formatTime(65.9)).toBe("1:05");
    expect(formatTime(-3)).toBe("0:00");
  });
});

describe("isEffectivelyMono (D20)", () => {
  const sine = (n: number, amp: number) => Float32Array.from({ length: n }, (_, i) => amp * Math.sin(i / 7));
  it("detecta dos canales iguales", () => {
    const a = sine(10000, 0.5);
    expect(isEffectivelyMono(a, a.slice())).toBe(true);
  });
  it("detecta estéreo de verdad", () => {
    expect(isEffectivelyMono(sine(10000, 0.5), sine(10000, 0.3))).toBe(false);
    expect(isEffectivelyMono(sine(10000, 0.5), new Float32Array(10000))).toBe(false);
  });
  it("el silencio cuenta como mono", () => {
    expect(isEffectivelyMono(new Float32Array(100), new Float32Array(100))).toBe(true);
  });
});

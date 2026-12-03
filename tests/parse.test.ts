import { describe, expect, it } from "vitest";
import { loadPatterns } from "../src/patterns";
import { parseDrumPattern, parseNotePattern, PatternError } from "../src/patterns/parse";
import { A_MINOR_PITCH_CLASSES, KEYBOARD_NOTES, noteToMidi, pentatonicMidi } from "../src/patterns/theory";

describe("parseDrumPattern", () => {
  it("convierte cada voz en golpes por paso con acentos", () => {
    const p = parseDrumPattern({ name: "t", voices: { kick: "X... x... .... ....", hat: "x.x. .... .... ...." } });
    expect(p.steps).toHaveLength(16);
    expect(p.steps[0]).toEqual([
      { voice: "kick", velocity: 1 },
      { voice: "hat", velocity: 0.75 },
    ]);
    expect(p.steps[2]).toEqual([{ voice: "hat", velocity: 0.75 }]);
    expect(p.steps[4]).toEqual([{ voice: "kick", velocity: 0.75 }]);
    expect(p.steps[1]).toEqual([]);
  });

  it("rechaza longitudes y caracteres inválidos nombrando el patrón", () => {
    expect(() => parseDrumPattern({ name: "Corto", voices: { kick: "x..." } })).toThrow(/Corto.*4 pasos/);
    expect(() => parseDrumPattern({ name: "Raro", voices: { kick: "x..o ............" } })).toThrow(PatternError);
    expect(() => parseDrumPattern({ name: "Raro", voices: { kick: "x..o ............" } })).toThrow(/Raro.*"o"/);
  });
});

describe("parseNotePattern", () => {
  it("repite un compás sobre los 4 acordes y resuelve la raíz de cada uno", () => {
    const p = parseNotePattern({ name: "b", bars: ["1... .... .... ...."] }, "bass");
    expect(p.steps).toHaveLength(64);
    expect(p.steps[0]?.notes).toEqual(["A2"]);
    expect(p.steps[16]?.notes).toEqual(["F2"]);
    expect(p.steps[32]?.notes).toEqual(["C3"]);
    expect(p.steps[48]?.notes).toEqual(["G2"]);
    expect(p.steps[1]).toBeNull();
  });

  it("calcula la duración con los guiones", () => {
    const p = parseNotePattern({ name: "b", bars: ["1--- 5-.. 8... ...."] }, "bass");
    expect(p.steps[0]).toMatchObject({ dur: 4 });
    expect(p.steps[4]).toMatchObject({ dur: 2, notes: ["E3"] });
    expect(p.steps[8]).toMatchObject({ dur: 1, notes: ["A3"] });
  });

  it("una nota mantenida puede cruzar el compás", () => {
    const p = parseNotePattern({ name: "m", bars: ["...0 ---- ---- ----", "---- ---- ---- ...."] }, "melody");
    expect(p.steps[3]).toMatchObject({ notes: ["A3"], dur: 13 + 12 });
  });

  it("resuelve acordes completos y notas sueltas con la tercera correcta", () => {
    const p = parseNotePattern({ name: "c", bars: ["c.3. .... .... ...."] }, "chords");
    expect(p.steps[0]?.notes).toEqual(["A3", "C4", "E4"]);
    expect(p.steps[2]?.notes).toEqual(["C4"]); // tercera menor de Am
    expect(p.steps[18]?.notes).toEqual(["A3"]); // tercera mayor de F (F3 + 4)
  });

  it("rechaza guiones sin nota, compases mal medidos y caracteres de otra fila", () => {
    expect(() => parseNotePattern({ name: "X", bars: ["-... .... .... ...."] }, "bass")).toThrow(/sin nota/);
    expect(() => parseNotePattern({ name: "X", bars: ["1.-. .... .... ...."] }, "bass")).toThrow(/sin nota/);
    expect(() => parseNotePattern({ name: "X", bars: ["1..."] }, "bass")).toThrow(/compás 1 tiene 4 pasos/);
    expect(() => parseNotePattern({ name: "X", bars: ["c... .... .... ...."] }, "bass")).toThrow(/"c"/);
    expect(() => parseNotePattern({ name: "X", bars: ["1", "1", "1"] }, "bass")).toThrow(/3 compases/);
  });
});

describe("patrones de datos", () => {
  const all = loadPatterns();

  it("hay 4 variaciones por fila y todas parsean", () => {
    expect(all.drums).toHaveLength(4);
    expect(all.bass).toHaveLength(4);
    expect(all.chords).toHaveLength(4);
    expect(all.melody).toHaveLength(4);
    for (const p of all.drums) expect(p.steps).toHaveLength(16);
    for (const p of [...all.bass, ...all.chords, ...all.melody]) expect(p.steps).toHaveLength(64);
  });

  it("todas las notas están en La menor (CA6)", () => {
    const notes = [...all.bass, ...all.chords, ...all.melody].flatMap((p) =>
      p.steps.flatMap((e) => e?.notes ?? []),
    );
    expect(notes.length).toBeGreaterThan(0);
    for (const n of [...notes, ...KEYBOARD_NOTES]) {
      expect(A_MINOR_PITCH_CLASSES.has(noteToMidi(n) % 12), n).toBe(true);
    }
  });

  it("el teclado es A C D E G A C D", () => {
    expect(KEYBOARD_NOTES).toEqual(["A4", "C5", "D5", "E5", "G5", "A5", "C6", "D6"]);
    expect(pentatonicMidi(0)).toBe(57);
  });
});

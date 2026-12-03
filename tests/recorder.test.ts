import { describe, expect, it } from "vitest";
import { LoopRecorder } from "../src/sequencer/recorder";

type Ev = { note: string };
const make = () => new LoopRecorder<Ev>((e) => e.note);

/** Avanza el reloj de `from` a `to` (incluido) y devuelve lo que sonó en cada paso. */
function run(r: LoopRecorder<Ev>, from: number, to: number): Map<number, string[]> {
  const out = new Map<number, string[]>();
  for (let s = from; s <= to; s++) {
    const evs = r.step(s);
    if (evs.length) out.set(s, evs.map((e) => e.event.note));
  }
  return out;
}

describe("LoopRecorder", () => {
  it("arma en el siguiente compás y fija el anchor", () => {
    const r = make();
    expect(r.arm(5.3)).toBe(16);
    expect(r.anchor).toBe(16);
    expect(r.status).toBe("armed");
    r.step(15);
    expect(r.status).toBe("armed");
    r.step(16);
    expect(r.status).toBe("recording");
    r.step(47);
    expect(r.status).toBe("recording");
    r.step(48);
    expect(r.status).toBe("idle");
  });

  it("con el transporte recién arrancado graba desde el paso 0", () => {
    const r = make();
    expect(r.arm(0)).toBe(0);
  });

  it("guarda en (paso - anchor) mod 32 y repite en bucle (CA4)", () => {
    const r = make();
    r.arm(5); // anchor 16
    run(r, 6, 19);
    r.capture(20.2, { note: "A" }); // paso 20 → índice 4
    run(r, 20, 47);
    const played = run(r, 48, 120);
    expect([...played.keys()]).toEqual([52, 84, 116]);
  });

  it("descarta lo tocado fuera de la ventana de grabación", () => {
    const r = make();
    r.arm(5);
    expect(r.capture(10, { note: "A" })).toBeNull(); // antes del inicio
    expect(r.capture(15.6, { note: "B" })).not.toBeNull(); // redondea al paso 16
    expect(r.capture(49, { note: "C" })).toBeNull(); // después del final
    expect(r.eventCount).toBe(1);
  });

  it("captura aunque el reloj (lookahead) ya haya cerrado el estado", () => {
    const r = make();
    r.arm(0);
    run(r, 0, 32); // el reloj va por delante: ya marcó el final
    expect(r.status).toBe("idle");
    expect(r.capture(31.2, { note: "A" })).not.toBeNull();
  });

  it("una nota redondeada hacia delante no suena dos veces en la misma vuelta (CA4)", () => {
    const r = make();
    r.arm(0);
    run(r, 0, 9);
    // Se toca en 9.6 → paso 10, que el reloj aún no ha procesado.
    r.capture(9.6, { note: "A" });
    const played = run(r, 10, 80);
    expect([...played.keys()]).toEqual([42, 74]);
  });

  it("overdub: se alinea con el loop existente y no duplica eventos iguales", () => {
    const r = make();
    r.arm(0);
    r.capture(4, { note: "A" });
    run(r, 0, 40);
    expect(r.arm(40)).toBe(48);
    expect(r.anchor).toBe(0);
    r.capture(56, { note: "B" }); // índice 24
    expect(r.capture(68, { note: "A" })).toBeNull(); // índice 4 ya tiene "A"
    r.capture(68, { note: "C" }); // índice 4, nota distinta
    run(r, 41, 99);
    const played = run(r, 100, 131);
    expect(played.get(100)).toEqual(["A", "C"]);
    expect(played.get(120)).toEqual(["B"]);
  });

  it("calcula la duración al soltar", () => {
    const r = make();
    r.arm(0);
    const rec = r.capture(2, { note: "A" })!;
    r.release(rec, 5.8);
    expect(rec.dur).toBe(4);
    const short = r.capture(8, { note: "B" })!;
    r.release(short, 8.1);
    expect(short.dur).toBe(1);
  });

  it("borrar vacía el loop y libera el anchor", () => {
    const r = make();
    r.arm(0);
    r.capture(2, { note: "A" });
    run(r, 0, 40);
    r.clear();
    expect(r.hasLoop).toBe(false);
    expect(r.anchor).toBeNull();
    expect(r.arm(40)).toBe(48);
    expect(r.anchor).toBe(48);
  });

  it("al parar el transporte conserva el loop y suena desde el principio (D3)", () => {
    const r = make();
    r.arm(5); // anchor 16
    r.capture(20, { note: "A" }); // índice 4
    run(r, 6, 30);
    r.onTransportStop();
    expect(r.status).toBe("idle");
    expect(r.hasLoop).toBe(true);
    // El transporte vuelve a 0: el índice 4 corresponde al paso 20 y al 52.
    const played = run(r, 0, 60);
    expect([...played.keys()]).toEqual([20, 52]);
    expect(r.capture(3, { note: "B" })).toBeNull(); // ya no se graba
  });

  it("exporta e importa el loop: suena en los mismos pasos (CA4 de la sesión)", () => {
    const a = make();
    a.arm(5); // anchor 16
    a.capture(20, { note: "A" });
    const rec = a.capture(30, { note: "B" })!;
    a.release(rec, 33);
    run(a, 6, 47);
    const snap = a.snapshot()!;
    expect(snap.anchor).toBe(16);
    expect(snap.events).toEqual([
      { idx: 4, event: { note: "A" }, dur: 1 },
      { idx: 14, event: { note: "B" }, dur: 3 },
    ]);

    const b = make();
    b.restore(snap);
    const played = run(b, 0, 63);
    expect([...played.keys()]).toEqual([20, 30, 52, 62]); // suena desde la primera vuelta
    expect(b.status).toBe("idle");
  });

  it("sin loop no exporta nada y restaurar un loop vacío libera el anchor", () => {
    const r = make();
    expect(r.snapshot()).toBeNull();
    r.restore({ anchor: 8, events: [{ idx: 99, event: { note: "A" }, dur: 1 }] });
    expect(r.hasLoop).toBe(false);
    expect(r.anchor).toBeNull();
  });
});

import type { NotePatternDef } from "./types";

// Grados relativos al acorde: 1 raíz, 3 tercera, 5 quinta, 8 octava.
export const BASS_PATTERNS: NotePatternDef[] = [
  { name: "Raíz", bars: ["1--- 1--- 1--- 1-.."] },
  { name: "Octavas", bars: ["1.8. 1.8. 1.8. 1.8."] },
  { name: "Funky", bars: ["1..8 1..5 ..1. 8.5."] },
  {
    name: "Largo",
    bars: ["1--- ---- ---- ----", "1--- ---- ---- ----", "1--- ---- ---- ----", "1--- ---- 5--- ----"],
  },
];

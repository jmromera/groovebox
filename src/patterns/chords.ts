import type { NotePatternDef } from "./types";

// c = acorde completo; 1 3 5 8 = nota suelta del acorde.
export const CHORD_PATTERNS: NotePatternDef[] = [
  { name: "Pad", bars: ["c--- ---- ---- ---."] },
  { name: "Golpes", bars: ["..c. ..c. ..c. ..c."] },
  { name: "Arpegio", bars: ["1.3. 5.8. 5.3. 1.3."] },
  { name: "Ritmo", bars: ["c-.c -.c- ..c- .c-."] },
];

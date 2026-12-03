import type { NotePatternDef } from "./types";

// Grados de la pentatónica de La menor: 0=A3 1=C4 2=D4 3=E4 4=G4 5=A4 6=C5 7=D5 8=E5 9=G5.
// Un compás por acorde: Am | F | C | G.
export const MELODY_PATTERNS: NotePatternDef[] = [
  {
    name: "Canto",
    bars: ["5-.. 6-.. 8--- 7-6-", "5--- ---- 3-.. 5-6-", "8-.. 7-.. 6--- 4---", "7--- 6-4- 5--- ----"],
  },
  {
    name: "Saltos",
    bars: ["5.5. 6.5. 3.5. 6.8.", "6.5. 3.2. 3--- ----", "4.4. 6.4. 3.4. 6.7.", "8-7- 6-4- 5--- ----"],
  },
  {
    name: "Grave",
    bars: ["0--- 1-2- 3--- ----", ".... .... 3-2- 1-0-", "1--- 2-3- 4--- ----", ".... .... 4-3- 2-3-"],
  },
  {
    name: "Agudo",
    bars: ["8..8 ..9- 8..7 ..6.", "5--- ---- ---- ----", "8..8 ..9- 8..9 ..8.", "7--- ---- --6- 7---"],
  },
];

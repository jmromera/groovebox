import type { DrumPatternDef } from "./types";

// 1 compás, 16 semicorcheas. Pasos:   1 e & a 2 e & a 3 e & a 4 e & a
export const DRUM_PATTERNS: DrumPatternDef[] = [
  {
    name: "Pop",
    voices: {
      kick:  "X... ..x. X... ....",
      snare: ".... X... .... X...",
      hat:   "x.x. x.x. x.x. x.x.",
    },
  },
  {
    name: "Disco",
    voices: {
      kick:  "X... X... X... X...",
      clap:  ".... X... .... X...",
      hat:   "x... x... x... x...",
      ohat:  "..x. ..x. ..x. ..x.",
    },
  },
  {
    name: "Hip-hop",
    voices: {
      kick:  "X... ..x. ..X. x...",
      snare: ".... X... .... X...",
      hat:   "x.x. x.x. x.x. x.xx",
    },
  },
  {
    name: "Breakbeat",
    voices: {
      kick:  "X.x. .... ..Xx ....",
      snare: ".... X..x .x.. X..x",
      hat:   "x.x. x.x. x.x. x.x.",
    },
  },
];

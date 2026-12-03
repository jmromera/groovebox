import * as Tone from "tone";
import { djFilterFreqs } from "./djFilter";

/** Filtro DJ de un solo knob: paso alto → paso bajo. Lo usan el bus maestro y la canción. */
export class DjFilter {
  private readonly hp = new Tone.Filter({ type: "highpass", frequency: 20, rolloff: -24, Q: 1 });
  private readonly lp = new Tone.Filter({ type: "lowpass", frequency: 20000, rolloff: -24, Q: 1 });
  readonly input: Tone.InputNode = this.hp;
  readonly output: Tone.ToneAudioNode = this.lp;

  constructor() {
    this.hp.connect(this.lp);
  }

  /** -1 paso bajo, 0 sin filtro, +1 paso alto. */
  set(v: number): void {
    const { lp, hp } = djFilterFreqs(v);
    const q = Math.abs(v) < 0.04 ? 1 : 1 + 5 * Math.abs(v);
    this.lp.frequency.rampTo(lp, 0.05);
    this.hp.frequency.rampTo(hp, 0.05);
    this.lp.Q.rampTo(v < 0 ? q : 1, 0.05);
    this.hp.Q.rampTo(v > 0 ? q : 1, 0.05);
  }
}

import * as Tone from "tone";
import type { DrumVoice } from "../../patterns/types";
import { guarded, StrictTime } from "./safeTime";

/** Un kit sintetizado. Crea uno por uso (secuencia, directo, loop) para evitar colisiones. */
export interface DrumKit {
  trigger(voice: DrumVoice, time: number, velocity?: number): void;
}

const CLAP_DECAYS = [0.01, 0.01, 0.11];

function noiseVoice(
  noise: "white" | "pink",
  decay: number,
  filter: Partial<Tone.FilterOptions>,
  out: Tone.InputNode,
  volumeDb: number,
): Tone.NoiseSynth {
  const f = new Tone.Filter(filter);
  const synth = new Tone.NoiseSynth({
    noise: { type: noise },
    envelope: { attack: 0.001, decay, sustain: 0, release: 0.01 },
    volume: volumeDb,
  });
  synth.chain(f, out as Tone.ToneAudioNode);
  return synth;
}

export function createDrumKit(out: Tone.InputNode): DrumKit {
  const kick = new Tone.MembraneSynth({
    pitchDecay: 0.045,
    octaves: 6,
    envelope: { attack: 0.001, decay: 0.4, sustain: 0, release: 0.05 },
    volume: 0,
  }).connect(out);

  // Caja: ruido filtrado + un cuerpo tonal corto.
  const snareNoise = noiseVoice("white", 0.16, { type: "highpass", frequency: 1500, Q: 0.7 }, out, -8);
  const snareBody = new Tone.MembraneSynth({
    pitchDecay: 0.02,
    octaves: 2,
    envelope: { attack: 0.001, decay: 0.1, sustain: 0, release: 0.02 },
    volume: -14,
  }).connect(out);

  const hat = noiseVoice("white", 0.045, { type: "highpass", frequency: 8000, Q: 0.5 }, out, -16);
  const ohat = noiseVoice("white", 0.28, { type: "highpass", frequency: 7000, Q: 0.5 }, out, -18);
  const crash = noiseVoice("white", 1.3, { type: "highpass", frequency: 5000, Q: 0.3 }, out, -18);
  // Palmada: tres ráfagas muy juntas (las manos no suenan a la vez). Cada ráfaga tiene
  // su propio sinte para que ninguno se reinicie dentro del mismo golpe.
  const clapBursts = CLAP_DECAYS.map((decay) =>
    noiseVoice("pink", decay, { type: "bandpass", frequency: 1200, Q: 1.2 }, out, -6),
  );

  const clocks: Record<DrumVoice, StrictTime> = {
    kick: new StrictTime(),
    snare: new StrictTime(),
    hat: new StrictTime(),
    ohat: new StrictTime(),
    crash: new StrictTime(),
    clap: new StrictTime(),
  };

  return {
    trigger(voice, time, velocity = 0.8) {
      const t = clocks[voice].next(time);
      guarded(voice, () => {
        switch (voice) {
          case "kick":
            kick.triggerAttackRelease("C1", "8n", t, velocity);
            break;
          case "snare":
            snareNoise.triggerAttackRelease("16n", t, velocity);
            snareBody.triggerAttackRelease("G2", "32n", t, velocity);
            break;
          case "hat":
            hat.triggerAttackRelease("32n", t, velocity);
            break;
          case "ohat":
            ohat.triggerAttackRelease("8n", t, velocity);
            break;
          case "crash":
            crash.triggerAttackRelease("2n", t, velocity);
            break;
          case "clap":
            CLAP_DECAYS.forEach((decay, i) =>
              clapBursts[i]!.triggerAttackRelease(decay, t + i * 0.012, velocity * (0.7 + i * 0.15)),
            );
            break;
        }
      });
    },
  };
}

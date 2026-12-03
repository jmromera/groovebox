/**
 * Estado guardable de la mesa y su lectura segura desde JSON. Módulo puro (ADR 0001).
 * Todo lo que se lee se valida: lo dañado se descarta y lo fuera de rango se ajusta.
 */

import { KEYBOARD_NOTES } from "../patterns/theory";
import { DRUM_VOICES, ROW_IDS, type DrumVoice, type RowId } from "../patterns/types";
import type { LiveEvent } from "../sequencer/liveEvent";
import { LOOP_STEPS, type LoopSnapshot } from "../sequencer/recorder";
import { clampBpm } from "../sequencer/tapTempo";

export const SESSION_VERSION = 1;
export const VOLUME_MIN_DB = -30;
export const VOLUME_MAX_DB = 6;
const PADS_PER_ROW = 4;

export interface RowSession {
  active: number | null;
  /** dB; -Infinity = silencio. */
  volume: number;
  muted: boolean;
}

export interface Session {
  bpm: number;
  rows: Record<RowId, RowSession>;
  keysVolume: number;
  percVolume: number;
  masterVolume: number;
  /** -1…1 */
  filter: number;
  /** 0…1 */
  reverb: number;
  echo: boolean;
  loop: LoopSnapshot<LiveEvent> | null;
}

// ── Escritura ──────────────────────────────────────────────────────────

/** JSON no admite -Infinity: el silencio se guarda como null. */
const encodeDb = (db: number): number | null => (Number.isFinite(db) ? db : null);

export function serializeSession(s: Session): string {
  return JSON.stringify({
    version: SESSION_VERSION,
    ...s,
    rows: Object.fromEntries(ROW_IDS.map((id) => [id, { ...s.rows[id], volume: encodeDb(s.rows[id].volume) }])),
    keysVolume: encodeDb(s.keysVolume),
    percVolume: encodeDb(s.percVolume),
    masterVolume: encodeDb(s.masterVolume),
  });
}

// ── Lectura ────────────────────────────────────────────────────────────

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const num = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Volumen guardado: null = silencio; al mínimo o por debajo, silencio; si no, ajustado al rango. */
function readDb(v: unknown, fallback: number): number {
  if (v === null) return -Infinity;
  const n = num(v);
  if (n === undefined) return fallback;
  return n <= VOLUME_MIN_DB ? -Infinity : clamp(n, VOLUME_MIN_DB, VOLUME_MAX_DB);
}

function readPad(v: unknown): number | null {
  const n = num(v);
  if (n === undefined) return null;
  return clamp(Math.round(n), 0, PADS_PER_ROW - 1);
}

function readLiveEvent(v: unknown): LiveEvent | null {
  if (!isObj(v)) return null;
  if (v.kind === "key" && typeof v.note === "string" && KEYBOARD_NOTES.includes(v.note)) {
    return { kind: "key", note: v.note };
  }
  if (v.kind === "perc" && typeof v.voice === "string" && DRUM_VOICES.includes(v.voice as DrumVoice)) {
    return { kind: "perc", voice: v.voice as DrumVoice };
  }
  return null;
}

function readLoop(v: unknown): LoopSnapshot<LiveEvent> | null {
  if (!isObj(v) || !Array.isArray(v.events)) return null;
  const anchor = num(v.anchor);
  if (anchor === undefined) return null;
  const events = v.events.flatMap((e) => {
    if (!isObj(e)) return [];
    const idx = num(e.idx);
    const event = readLiveEvent(e.event);
    if (idx === undefined || !Number.isInteger(idx) || idx < 0 || idx >= LOOP_STEPS || !event) return [];
    return [{ idx, event, dur: clamp(Math.round(num(e.dur) ?? 1), 1, LOOP_STEPS) }];
  });
  return events.length ? { anchor: Math.round(anchor), events } : null;
}

/**
 * Lee una sesión guardada. Devuelve null si el JSON no es válido, no es un objeto o es
 * de otra versión. Lo que falte o esté dañado toma el valor de `fallback`.
 */
export function parseSession(json: string | null, fallback: Session): Session | null {
  if (!json) return null;
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return null;
  }
  if (!isObj(data) || data.version !== SESSION_VERSION) return null;

  const rowsIn = isObj(data.rows) ? data.rows : {};
  const rows = Object.fromEntries(
    ROW_IDS.map((id) => {
      const r = isObj(rowsIn[id]) ? (rowsIn[id] as Obj) : {};
      const def = fallback.rows[id];
      const row: RowSession = {
        active: "active" in r ? readPad(r.active) : def.active,
        volume: "volume" in r ? readDb(r.volume, def.volume) : def.volume,
        muted: typeof r.muted === "boolean" ? r.muted : def.muted,
      };
      return [id, row];
    }),
  ) as Record<RowId, RowSession>;

  const bpm = num(data.bpm);
  return {
    bpm: bpm !== undefined ? clampBpm(bpm) : fallback.bpm,
    rows,
    keysVolume: "keysVolume" in data ? readDb(data.keysVolume, fallback.keysVolume) : fallback.keysVolume,
    percVolume: "percVolume" in data ? readDb(data.percVolume, fallback.percVolume) : fallback.percVolume,
    masterVolume: "masterVolume" in data ? readDb(data.masterVolume, fallback.masterVolume) : fallback.masterVolume,
    filter: clamp(num(data.filter) ?? fallback.filter, -1, 1),
    reverb: clamp(num(data.reverb) ?? fallback.reverb, 0, 1),
    echo: typeof data.echo === "boolean" ? data.echo : fallback.echo,
    loop: readLoop(data.loop),
  };
}

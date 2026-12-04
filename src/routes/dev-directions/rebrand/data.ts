// The real curriculum shape for the Phase 10 direction screens (home, lesson, tracks). Every count
// comes from docs/coverage/atoms.json; only the learner's progress is a fixed sample. Dev-only chunk.
import coverage from "../../../../docs/coverage/atoms.json";

interface Atom {
  id: string;
  phase: string;
  track: number;
  chapter: number;
  title: string;
  trackTitle: string;
  microLessons: { slug: string; title: string; minutes: number }[];
}

export interface TrackSummary {
  id: number;
  title: string;
  chapters: number;
  atoms: number;
  micro: number;
  minutes: number;
  /** Position in roadmap order (0 = first track the learner meets). */
  order: number;
  zone: ZoneId;
  /** Micro-lessons the sample learner has finished in this track. */
  done: number;
}

export type ZoneId = "pitch" | "world" | "bench" | "analysis" | "recruitment" | "boardroom";

export interface Zone {
  id: ZoneId;
  name: string;
  /** Short mono code for the drawings. */
  code: string;
  /** Track ids in this zone, in roadmap order. */
  tracks: number[];
}

/**
 * The six zones a career walks through, from the pitch to the sporting director's office. The
 * grouping is a Phase 10 design decision (the atoms carry no zone); the track ids are real.
 */
const ZONE_TRACKS: Record<ZoneId, { name: string; code: string; ids: number[] }> = {
  pitch: { name: "The game", code: "Z1", ids: [0, 1, 2, 3, 29, 4, 5, 30, 6, 7, 8, 9] },
  world: { name: "The game’s world", code: "Z2", ids: [36, 37, 46, 32, 33, 38] },
  bench: { name: "Bench and training ground", code: "Z3", ids: [10, 11, 12, 31, 14] },
  analysis: { name: "Analysis and data", code: "Z4", ids: [13, 15, 16, 17, 18, 19, 40, 20] },
  recruitment: { name: "Scouting and transfers", code: "Z5", ids: [21, 22, 41, 23, 34, 24] },
  boardroom: {
    name: "Club and boardroom",
    code: "Z6",
    ids: [35, 25, 45, 26, 39, 42, 44, 27, 43, 28],
  },
};

export const ZONE_ORDER: readonly ZoneId[] = [
  "pitch",
  "world",
  "bench",
  "analysis",
  "recruitment",
  "boardroom",
];

/** Sample progress: the learner finished this many micro-lessons, in roadmap order. */
export const SAMPLE_DONE_MICRO = 14;

const atoms = (coverage as { atoms: Atom[] }).atoms;

function phaseKey(phase: string): number[] {
  return phase.split(".").map((p) => Number.parseInt(p, 10));
}

function comparePhase(a: string, b: string): number {
  const x = phaseKey(a);
  const y = phaseKey(b);
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) {
    const d = (x[i] ?? -1) - (y[i] ?? -1);
    if (d !== 0) return d;
  }
  return 0;
}

/** Atoms in roadmap order (phase, then track, chapter, atom id). */
export const ROADMAP: readonly Atom[] = [...atoms].sort(
  (a, b) => comparePhase(a.phase, b.phase) || a.id.localeCompare(b.id, "en", { numeric: true }),
);

function summarise(): TrackSummary[] {
  const zoneOf = new Map<number, ZoneId>();
  for (const z of ZONE_ORDER) for (const id of ZONE_TRACKS[z].ids) zoneOf.set(id, z);
  const byId = new Map<number, TrackSummary>();
  const chapters = new Map<number, Set<number>>();
  let remaining = SAMPLE_DONE_MICRO;
  for (const a of ROADMAP) {
    let t = byId.get(a.track);
    if (!t) {
      t = {
        id: a.track,
        title: a.trackTitle,
        chapters: 0,
        atoms: 0,
        micro: 0,
        minutes: 0,
        order: byId.size,
        zone: zoneOf.get(a.track) ?? "pitch",
        done: 0,
      };
      byId.set(a.track, t);
      chapters.set(a.track, new Set());
    }
    chapters.get(a.track)?.add(a.chapter);
    t.atoms += 1;
    t.micro += a.microLessons.length;
    t.minutes += a.microLessons.reduce((s, m) => s + m.minutes, 0);
    const take = Math.min(remaining, a.microLessons.length);
    t.done += take;
    remaining -= take;
  }
  for (const t of byId.values()) t.chapters = chapters.get(t.id)?.size ?? 0;
  return [...byId.values()];
}

/** Every track with its real counts, in roadmap order. */
export const TRACKS: readonly TrackSummary[] = summarise();

export const ZONES: readonly Zone[] = ZONE_ORDER.map((id) => ({
  id,
  name: ZONE_TRACKS[id].name,
  code: ZONE_TRACKS[id].code,
  tracks: ZONE_TRACKS[id].ids,
}));

export function trackById(id: number): TrackSummary {
  const t = TRACKS.find((x) => x.id === id);
  if (!t) throw new Error(`no track ${id}`);
  return t;
}

export function zoneTracks(zone: Zone): TrackSummary[] {
  return zone.tracks.map(trackById);
}

export const TOTALS = {
  tracks: TRACKS.length,
  micro: TRACKS.reduce((s, t) => s + t.micro, 0),
  minutes: TRACKS.reduce((s, t) => s + t.minutes, 0),
  done: TRACKS.reduce((s, t) => s + t.done, 0),
};

/** The next micro-lesson after the sample progress, and the track it belongs to. */
export const NEXT = (() => {
  let seen = 0;
  for (const a of ROADMAP) {
    for (const m of a.microLessons) {
      if (seen === SAMPLE_DONE_MICRO) return { track: trackById(a.track), lesson: m, atom: a };
      seen += 1;
    }
  }
  throw new Error("sample progress is past the end of the roadmap");
})();

/** Two-digit track code, e.g. 1 -> "T01". */
export function trackCode(id: number): string {
  return `T${String(id).padStart(2, "0")}`;
}

/** Thousands with a thin space, as the drawings print them: 1318 -> "1 318". */
export function figure(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

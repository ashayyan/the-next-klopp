// The club building with the learner's real progress on it (Phase 12, UI-01 and UI-02). Pure: the
// floors come from the generated module, the learner's finished lessons and this build's lessons
// come in as arguments, so home and the tracks map read the same state and tests pass their own.
// Squares are counts drawn as marks (DESIGN.md §7): in each track the finished lessons fill the
// first squares, this build's other lessons the next ones, and the rest are still to come. The
// learner's next lesson is the first square after the finished ones. Counting, rather than a
// position per lesson, keeps the shipped module to counts only (12-CONTEXT D-02, shell budget).
import type { BuildingFloor } from "../../../scripts/design/building.ts";
import { TRACKS } from "../../content/tracks.ts";

/** One micro-lesson square: finished, in this build to study, or still to come. */
export type Mark = "done" | "open" | "todo";

export interface TrackState {
  n: number;
  title: string;
  chapters: number;
  minutes: number;
  marks: Mark[];
  done: number;
  /** Micro-lessons of this track that are lessons in this build. */
  open: number;
  /** The route of the track page, for a track with at least one lesson in this build. */
  href: string | null;
  /** The track of the learner's next lesson: the one orange thing on the view. */
  next: boolean;
}

export interface FloorState {
  letter: string;
  name: string;
  tracks: TrackState[];
  micro: number;
  done: number;
  open: number;
  next: boolean;
}

export interface BuildingState {
  floors: FloorState[];
  totals: { tracks: number; micro: number; done: number; open: number };
  /** Index of the floor that holds the next track, or -1 when nothing is next. */
  nextFloor: number;
  nextTrack: TrackState | null;
}

/** "T01" for track 1. */
export function trackCode(n: number): string {
  return `T${String(n).padStart(2, "0")}`;
}

/** Thousands with a thin space, as the drawings print them: 1180 -> "1 180". */
export function figure(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

/** Track number of a track id such as `t07-transitions`, or null for an id without one. */
export function trackNumberOf(trackId: string): number | null {
  const m = /^t([0-9]{2})-/.exec(trackId);
  return m ? Number(m[1]) : null;
}

export interface BuildingInput {
  floors: readonly BuildingFloor[];
  /** Ids of the lessons the learner finished. */
  finished: ReadonlySet<string>;
  /** The lessons in this build, fixtures left out: id and track id. */
  built: readonly { id: string; track: string }[];
  /** Id of the learner's next lesson (resume or next), or null. */
  nextLessonId: string | null;
}

export function buildingState({
  floors,
  finished,
  built,
  nextLessonId,
}: BuildingInput): BuildingState {
  const builtBy = new Map<number, number>();
  const doneBy = new Map<number, number>();
  let nextN: number | null = null;
  for (const lesson of built) {
    const n = trackNumberOf(lesson.track);
    if (n === null) continue;
    builtBy.set(n, (builtBy.get(n) ?? 0) + 1);
    if (finished.has(lesson.id)) doneBy.set(n, (doneBy.get(n) ?? 0) + 1);
    if (lesson.id === nextLessonId) nextN = n;
  }
  let nextFloor = -1;
  let nextTrack: TrackState | null = null;
  const states = floors.map((floor, fi): FloorState => {
    const tracks = floor.tracks.map((t): TrackState => {
      const open = Math.min(builtBy.get(t.n) ?? 0, t.micro);
      const done = Math.min(doneBy.get(t.n) ?? 0, open);
      const marks = Array.from(
        { length: t.micro },
        (_, i): Mark => (i < done ? "done" : i < open ? "open" : "todo"),
      );
      const brief = TRACKS[t.n];
      const state: TrackState = {
        n: t.n,
        title: t.title,
        chapters: t.chapters,
        minutes: t.minutes,
        marks,
        done,
        open,
        href: open > 0 && brief ? `/tracks/${brief.id}` : null,
        next: nextN === t.n,
      };
      if (state.next && nextTrack === null) {
        nextTrack = state;
        nextFloor = fi;
      }
      return state;
    });
    return {
      letter: floor.letter,
      name: floor.name,
      tracks,
      micro: tracks.reduce((s, t) => s + t.marks.length, 0),
      done: tracks.reduce((s, t) => s + t.done, 0),
      open: tracks.reduce((s, t) => s + t.open, 0),
      next: tracks.some((t) => t.next),
    };
  });
  return {
    floors: states,
    totals: {
      tracks: states.reduce((s, f) => s + f.tracks.length, 0),
      micro: states.reduce((s, f) => s + f.micro, 0),
      done: states.reduce((s, f) => s + f.done, 0),
      open: states.reduce((s, f) => s + f.open, 0),
    },
    nextFloor,
    nextTrack,
  };
}

// `loop-steps` model (07-17, D-15, 07-UI-SPEC "Loop lesson" and V4): pure rules for the Lesson Loop
// diagram, with no React so the unit tests and the walker oracle import the same functions.
// The one driver value is the stage index 0-7 (Inkworks rule 1); everything drawn is a function of
// it. The stages and their order come from the runtime (`LESSON_STAGES`, `stages.ts`), never a copy
// (Inkworks rule 3), so the diagram cannot disagree with the real Lesson Loop.
import { RAIL_LABEL, railStepFor } from "../../content/runtime/stages.ts";
import { LESSON_STAGES, type LessonStage } from "../../schemas/lesson.ts";

export const STAGE_COUNT = LESSON_STAGES.length;
export const LAST_STAGE = STAGE_COUNT - 1;

/** The name of one stage as the rail and the diagram show it; "Reveal" is its own mark. */
export function stageName(stage: LessonStage): string {
  return stage === "reveal" ? "Reveal" : RAIL_LABEL[railStepFor(stage)];
}

export const STAGE_NAMES: readonly string[] = LESSON_STAGES.map(stageName);

/** The diagram's own words (UI-SPEC "Loop lesson" copywriting row). */
export const NEXT_LESSON_LABEL = "Next lesson starts here";
export const REVIEWS_LABEL = "Reviews";
export const REVIEWS_NOTE = "Comes back on later days";

/** The stage index that follows `index`; it stops at Connect it and never wraps to Hook. */
export function nextStage(index: number): number {
  return Math.min(LAST_STAGE, clampStage(index) + 1);
}

/** The stage index before `index`; it stops at Hook. */
export function previousStage(index: number): number {
  return Math.max(0, clampStage(index) - 1);
}

/** Any number as a stage index 0-7 (a rounded, clamped value; NaN reads as 0). */
export function clampStage(index: number): number {
  if (!Number.isFinite(index)) return 0;
  return Math.min(LAST_STAGE, Math.max(0, Math.round(index)));
}

export type LoopSpeed = 0.5 | 1;
export const LOOP_SPEEDS: readonly LoopSpeed[] = [0.5, 1];

/** Play advances one stage every 3 s at 1x and every 6 s at 1/2. */
export function playIntervalMs(speed: LoopSpeed): number {
  return speed === 1 ? 3000 : 6000;
}

/** How long the current mark takes to move: `--duration-ui` (160 ms), instant under reduced motion. */
export function markMoveMs(reducedMotion: boolean): number {
  return reducedMotion ? 0 : 160;
}

/** One stage, "Hook, stage 1 of 8" (the polite live region). */
export function stageAnnouncement(index: number): string {
  const i = clampStage(index);
  return `${STAGE_NAMES[i]}, stage ${i + 1} of ${STAGE_COUNT}`;
}

// ---------------------------------------------------------------- driver

export interface LoopState {
  /** The driver: the current stage index, 0-7. */
  stage: number;
  /** One bit per stage that has been on show; every bit set means the touch step is done. */
  seen: number;
  playing: boolean;
  speed: LoopSpeed;
}

const ALL_SEEN = (1 << STAGE_COUNT) - 1;

export const START_STATE: LoopState = { stage: 0, seen: 1, playing: false, speed: 1 };

/** A step, a scrub or a press of Previous or Next: move to `index` and stop any play. */
export function goTo(state: LoopState, index: number): LoopState {
  const stage = clampStage(index);
  return { ...state, stage, seen: state.seen | (1 << stage), playing: false };
}

/** Play from here; at Connect it there is nowhere to go, so nothing starts (it never wraps). */
export function play(state: LoopState): LoopState {
  return state.stage >= LAST_STAGE ? state : { ...state, playing: true };
}

export function pause(state: LoopState): LoopState {
  return state.playing ? { ...state, playing: false } : state;
}

export function setSpeed(state: LoopState, speed: LoopSpeed): LoopState {
  return { ...state, speed };
}

/** One play timer firing: the next stage, and play stops on arriving at Connect it. */
export function tick(state: LoopState): LoopState {
  if (!state.playing) return state;
  const stage = nextStage(state.stage);
  return { ...state, stage, seen: state.seen | (1 << stage), playing: stage < LAST_STAGE };
}

/** The touch step is done once every stage has been on show. */
export function allStagesSeen(state: LoopState): boolean {
  return state.seen === ALL_SEEN;
}

// ---------------------------------------------------------------- rail bracket

export interface RailBracket {
  /** First and last stage index under the bracket. */
  from: number;
  to: number;
  label: string;
}

/** Stages that share one rail position, from the runtime (Predict and Reveal): "One step on the rail: Predict". */
export function railBrackets(): RailBracket[] {
  const out: RailBracket[] = [];
  let start = 0;
  for (let i = 1; i <= STAGE_COUNT; i += 1) {
    const here = LESSON_STAGES[i];
    const first = LESSON_STAGES[start];
    if (here !== undefined && first !== undefined && railStepFor(here) === railStepFor(first)) {
      continue;
    }
    if (first !== undefined && i - 1 > start) {
      out.push({
        from: start,
        to: i - 1,
        label: `One step on the rail: ${RAIL_LABEL[railStepFor(first)]}`,
      });
    }
    start = i;
  }
  return out;
}

// ---------------------------------------------------------------- geometry

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Pt {
  x: number;
  y: number;
}

export interface MarkLayout {
  index: number;
  name: string;
  /** Mark centre. */
  x: number;
  y: number;
  /** Clockwise angle from 12 o'clock, degrees. */
  angle: number;
  /** Where the label's text starts, its baseline and the SVG text-anchor. */
  labelX: number;
  labelY: number;
  anchor: "start" | "middle" | "end";
  /** The label's bounding box, for the overlap checks. */
  box: Box;
}

export interface ArcLayout {
  /** SVG path of the arc between two marks, trimmed to clear both marks. */
  d: string;
  /** The arrowhead polygon points, 8 px long. */
  head: string;
  /** True for the dashed arc from Connect it back to Hook. */
  dashed: boolean;
}

export interface TextLine {
  text: string;
  x: number;
  y: number;
  anchor: "start" | "middle" | "end";
}

export interface Annotation {
  lines: TextLine[];
  box: Box;
}

export interface LoopLayout {
  width: number;
  height: number;
  cx: number;
  cy: number;
  r: number;
  marks: MarkLayout[];
  arcs: ArcLayout[];
  bracket: { d: string; leader: string; note: Annotation };
  nextLesson: Annotation;
  reviews: { mark: Pt; branch: string; label: Annotation; note: Annotation };
}

/** The narrowest layout drawn; a narrower stage scales the whole drawing down. */
export const MIN_LAYOUT_WIDTH = 360;
export const MAX_RADIUS = 150;
export const MARK_RADIUS = 5;
export const CURRENT_RADIUS = 8;

const LABEL_HEIGHT = 18;
const LINE_HEIGHT = 18;
// Average glyph widths at 14 px, a little over so a box never under-reports its text.
const SEMIBOLD_CH = 8.3;
const REGULAR_CH = 7.7;
const ARROW_LENGTH = 8;
const ARROW_HALF = 3.5;

function rad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function onCircle(cx: number, cy: number, radius: number, deg: number): Pt {
  return { x: cx + radius * Math.sin(rad(deg)), y: cy - radius * Math.cos(rad(deg)) };
}

function textWidth(text: string, perChar: number): number {
  return Math.ceil(text.length * perChar);
}

function fix(n: number): string {
  return String(Math.round(n * 100) / 100);
}

/** A clockwise arc on the ring from `a0` to `a1` degrees, ending in an 8 px arrowhead. */
function arcBetween(cx: number, cy: number, r: number, a0: number, a1: number): ArcLayout {
  const trim = ((CURRENT_RADIUS + 4) / r) * (180 / Math.PI);
  const from = onCircle(cx, cy, r, a0 + trim);
  const to = onCircle(cx, cy, r, a1 - trim);
  const d = `M${fix(from.x)} ${fix(from.y)}A${fix(r)} ${fix(r)} 0 0 1 ${fix(to.x)} ${fix(to.y)}`;
  // The tangent at the end of a clockwise arc is (cos a, sin a) in screen coordinates.
  const end = a1 - trim;
  const tx = Math.cos(rad(end));
  const ty = Math.sin(rad(end));
  const base = { x: to.x - tx * ARROW_LENGTH, y: to.y - ty * ARROW_LENGTH };
  const left = { x: base.x - ty * ARROW_HALF, y: base.y + tx * ARROW_HALF };
  const right = { x: base.x + ty * ARROW_HALF, y: base.y - tx * ARROW_HALF };
  const head = `${fix(to.x)},${fix(to.y)} ${fix(left.x)},${fix(left.y)} ${fix(right.x)},${fix(right.y)}`;
  return { d, head, dashed: false };
}

function boxOf(x: number, baseline: number, w: number, anchor: TextLine["anchor"]): Box {
  const left = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2;
  return { x: left, y: baseline - 14, w, h: LABEL_HEIGHT };
}

function annotation(lines: TextLine[], perChar: number): Annotation {
  const boxes = lines.map((l) => boxOf(l.x, l.y, textWidth(l.text, perChar), l.anchor));
  const x0 = Math.min(...boxes.map((b) => b.x));
  const y0 = Math.min(...boxes.map((b) => b.y));
  const x1 = Math.max(...boxes.map((b) => b.x + b.w));
  const y1 = Math.max(...boxes.map((b) => b.y + b.h));
  return { lines, box: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } };
}

/**
 * The drawing for a stage width in px: eight marks clockwise from 12 o'clock, every name on the
 * outer side of its mark, the arcs between them, the Predict-Reveal bracket outside the ring, the
 * dashed arc back to Hook and the Reviews branch inside it. Below `MIN_LAYOUT_WIDTH` the same
 * drawing is returned (the SVG scales); the label boxes are in drawing units, and none overlaps
 * another or crosses the circle (model.test.ts checks 343, 720 and 1000 px).
 */
export function stageLayout(stageWidth: number): LoopLayout {
  const width = Math.max(MIN_LAYOUT_WIDTH, Math.round(stageWidth));
  // Room each side for the longest side label ("Connect it") plus its gap and the mark.
  const sideRoom = 101;
  const r = Math.min(MAX_RADIUS, Math.round(width / 2 - sideRoom));
  const cx = width / 2;
  const cy = r + 40;
  const bracket = railBrackets()[0];
  const bracketR = r + 13;

  const marks: MarkLayout[] = STAGE_NAMES.map((name, index) => {
    const angle = (360 / STAGE_COUNT) * index;
    const { x, y } = onCircle(cx, cy, r, angle);
    const w = textWidth(name, SEMIBOLD_CH);
    const underBracket = bracket !== undefined && index >= bracket.from && index <= bracket.to;
    let anchor: MarkLayout["anchor"];
    let labelX: number;
    let labelY: number;
    if (index === 0) {
      anchor = "middle";
      labelX = cx;
      labelY = cy - r - 14;
    } else if (angle === 180) {
      anchor = "middle";
      labelX = cx;
      labelY = cy + r + (underBracket ? 32 : 26);
    } else if (angle < 180) {
      anchor = "start";
      labelX = x + (underBracket ? 26 : 16);
      labelY = y + 5;
    } else {
      anchor = "end";
      labelX = x - 16;
      labelY = y + 5;
    }
    return {
      index,
      name,
      x,
      y,
      angle,
      labelX,
      labelY,
      anchor,
      box: boxOf(labelX, labelY, w, anchor),
    };
  });

  const arcs: ArcLayout[] = [];
  for (let i = 0; i < STAGE_COUNT; i += 1) {
    const a0 = (360 / STAGE_COUNT) * i;
    const arc = arcBetween(cx, cy, r, a0, a0 + 360 / STAGE_COUNT);
    arcs.push({ ...arc, dashed: i === STAGE_COUNT - 1 });
  }

  // The bracket: an arc just outside the ring across its marks, ticks at both ends and a leader
  // from its middle down to its note under the ring.
  const b0 = bracket ? (360 / STAGE_COUNT) * bracket.from - 9 : 0;
  const b1 = bracket ? (360 / STAGE_COUNT) * bracket.to + 9 : 0;
  const bs = onCircle(cx, cy, bracketR, b0);
  const be = onCircle(cx, cy, bracketR, b1);
  const ts = onCircle(cx, cy, bracketR - 7, b0);
  const te = onCircle(cx, cy, bracketR - 7, b1);
  const bm = onCircle(cx, cy, bracketR, (b0 + b1) / 2);
  const noteTop = cy + r + 44;
  const noteText = bracket?.label ?? "";
  const colon = noteText.indexOf(":");
  const noteLines =
    colon === -1 ? [noteText] : [noteText.slice(0, colon + 1), noteText.slice(colon + 2)];
  const noteWidth = Math.max(...noteLines.map((t) => textWidth(t, REGULAR_CH)));
  const noteX = Math.min(cx + 30, width - 6 - noteWidth);
  const note = annotation(
    noteLines.map((text, i) => ({
      text,
      x: noteX,
      y: noteTop + 14 + i * LINE_HEIGHT,
      anchor: "start" as const,
    })),
    REGULAR_CH,
  );
  const bracketLayout = {
    d: `M${fix(ts.x)} ${fix(ts.y)}L${fix(bs.x)} ${fix(bs.y)}A${fix(bracketR)} ${fix(bracketR)} 0 0 1 ${fix(be.x)} ${fix(be.y)}L${fix(te.x)} ${fix(te.y)}`,
    leader: `M${fix(bm.x)} ${fix(bm.y + 2)}L${fix(bm.x)} ${fix(noteTop)}`,
    note,
  };

  // "Next lesson starts here": two lines up and to the left of Hook, beside the dashed arc.
  const nextWords = NEXT_LESSON_LABEL.split(" ");
  const nextLesson = annotation(
    [
      { text: nextWords.slice(0, 2).join(" "), x: cx - 34, y: cy - r - 26, anchor: "end" },
      { text: nextWords.slice(2).join(" "), x: cx - 34, y: cy - r - 8, anchor: "end" },
    ],
    REGULAR_CH,
  );

  // The Reviews branch: a dotted line from Lock it in (left) to a small mark in the middle of the
  // ring; its label and note sit under the mark, inside the ring.
  const lock = marks[LESSON_STAGES.indexOf("lock-in")];
  const reviewsMark = { x: cx - 8, y: cy - 20 };
  const noteWords = REVIEWS_NOTE.split(" ");
  const reviews = {
    mark: reviewsMark,
    branch: lock
      ? `M${fix(lock.x + CURRENT_RADIUS + 4)} ${fix(lock.y)}L${fix(reviewsMark.x - 9)} ${fix(reviewsMark.y)}`
      : "",
    label: annotation([{ text: REVIEWS_LABEL, x: cx, y: cy + 6, anchor: "middle" }], SEMIBOLD_CH),
    note: annotation(
      [
        { text: noteWords.slice(0, 2).join(" "), x: cx, y: cy + 24, anchor: "middle" },
        { text: noteWords.slice(2).join(" "), x: cx, y: cy + 42, anchor: "middle" },
      ],
      REGULAR_CH,
    ),
  };

  return {
    width,
    height: Math.ceil(note.box.y + note.box.h + 8),
    cx,
    cy,
    r,
    marks,
    arcs,
    bracket: bracketLayout,
    nextLesson,
    reviews,
  };
}

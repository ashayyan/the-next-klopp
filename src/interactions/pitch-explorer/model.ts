// Pure core of the `pitch-explorer` interaction (08-09, D-11, 08-UI-SPEC "pitch-explorer"). No React:
// the component, its text version, the walker oracle and the unit tests import the same functions,
// so they can never disagree about a marking, a figure or a hit.
//
// One driver value, the selected marking id (Inkworks rule 1). The trace, the dimension glyphs and
// the readout are all a function of it. Every figure comes from `LAW1` (src/pitch/geometry.ts),
// which a test holds equal to the Law 1 excerpts of src-ifab-laws-2026-27: law1-centre-circle,
// law1-goal-area, law1-penalty-area, law1-penalty-mark, law1-penalty-arc, law1-corner-area and
// law1-goal-size. Nothing here is typed in again, and the drawing-only goal depth of the geometry
// file is never read as a Law value. The notes paraphrase the same excerpts plus law1-halfway-line
// and law1-penalty-mark-measure. Erasable TypeScript only.
import { type Arc, LAW1, type PitchGeometry, pitchGeometry } from "../../pitch/geometry.ts";

/** The Law 1 order of the markings (08-UI-SPEC "pitch-explorer"). */
export const MARKING_IDS = [
  "halfway-line",
  "centre-circle",
  "penalty-area",
  "goal-area",
  "penalty-mark",
  "penalty-arc",
  "corner-arc",
  "goal",
] as const;

export type MarkingId = (typeof MARKING_IDS)[number];

export const MARKING_NAMES: Readonly<Record<MarkingId, string>> = {
  "halfway-line": "Halfway line",
  "centre-circle": "Centre circle",
  "penalty-area": "Penalty area",
  "goal-area": "Goal area",
  "penalty-mark": "Penalty mark",
  "penalty-arc": "Penalty arc",
  "corner-arc": "Corner arc",
  goal: "Goal",
};

/** What the explorer draws on: the Premier League pitch (Pitch Standard, 105 m by 68 m). */
export const STAGE = { length: 105, width: 68 } as const;

export interface Pt {
  x: number;
  y: number;
}

/** One measurement of a marking: the Law's own figure in metres, as written (never rounded). */
export interface Measure {
  measure: string;
  value: string;
}

export interface MarkingReadout {
  name: string;
  /** In reading order; empty for a marking the Law gives no length for. */
  measures: readonly Measure[];
  /** One line of what the marking is, paraphrased from the same Law 1 passage. */
  note: string;
}

/** A Law figure as text: the number as written, with no trailing zeros added or taken. */
const fig = (n: number): string => String(n);

const READOUTS: Readonly<Record<MarkingId, Omit<MarkingReadout, "name">>> = {
  "halfway-line": {
    measures: [],
    note: "Joins the midpoints of the two touchlines and splits the pitch into halves.",
  },
  "centre-circle": {
    measures: [{ measure: "Radius", value: fig(LAW1.centreCircleRadius) }],
    note: "Drawn around the centre mark, at the midpoint of the halfway line.",
  },
  "penalty-area": {
    measures: [
      { measure: "Depth", value: fig(LAW1.penaltyAreaDepth) },
      { measure: "Width", value: fig(LAW1.penaltyAreaWidth) },
    ],
    note: "Drawn out from the inside of each goalpost and reaching into the field.",
  },
  "goal-area": {
    measures: [
      { measure: "Depth", value: fig(LAW1.goalAreaDepth) },
      { measure: "Width", value: fig(LAW1.goalAreaWidth) },
    ],
    note: "Drawn out from the inside of each goalpost, inside the penalty area.",
  },
  "penalty-mark": {
    measures: [{ measure: "Distance from the goal line", value: fig(LAW1.penaltyMarkDistance) }],
    note: "Measured from the centre of the mark to the back edge of the goal line.",
  },
  "penalty-arc": {
    measures: [{ measure: "Radius", value: fig(LAW1.penaltyArcRadius) }],
    note: "Drawn around each penalty mark, outside the penalty area.",
  },
  "corner-arc": {
    measures: [{ measure: "Radius", value: fig(LAW1.cornerArcRadius) }],
    note: "A quarter circle around each corner flagpost, inside the field.",
  },
  goal: {
    measures: [
      { measure: "Width", value: fig(LAW1.goalWidth) },
      { measure: "Height", value: fig(LAW1.goalHeight) },
    ],
    note: "Measured between the posts; the height runs from the ground to the lower edge of the crossbar.",
  },
};

/** The readout of a marking: its name, its Law 1 measurements and one line on what it is. */
export function readout(id: MarkingId): MarkingReadout {
  return { name: MARKING_NAMES[id], ...READOUTS[id] };
}

/** "{measure}: {value} m" (08-UI-SPEC copy). */
export function measureLine(m: Measure): string {
  return `${m.measure}: ${m.value} m`;
}

/** The text a screen reader hears after a selection: the name, then each measurement. */
export function announcement(id: MarkingId): string {
  const r = readout(id);
  const lines = r.measures.map(measureLine);
  return [r.name, ...lines].join(". ").concat(".");
}

/** "{i} of {n}" of the Slider (1-based; 07 review finding 7). */
export function markingPosition(order: readonly MarkingId[], id: MarkingId): string {
  return `${order.indexOf(id) + 1} of ${order.length}`;
}

/** The marking one step on in `order`, never wrapping: the ends stay where they are. */
export function step(
  id: MarkingId,
  delta: 1 | -1,
  order: readonly MarkingId[] = MARKING_IDS,
): MarkingId {
  const at = order.indexOf(id);
  if (at < 0) return order[0] ?? id;
  return order[Math.min(order.length - 1, Math.max(0, at + delta))] ?? id;
}

/** The marking at a 1-based Slider value, clamped to the list. */
export function markingAtPosition(order: readonly MarkingId[], position: number): MarkingId {
  const at = Math.min(order.length - 1, Math.max(0, Math.round(position) - 1));
  return order[at] ?? MARKING_IDS[0];
}

// ---------------------------------------------------------------------------------------------
// Dimension segments: where each measurement is drawn, on the right-hand end of the pitch.

/** A measurement drawn between two canonical points; `chip` is where its value chip prefers to sit. */
export interface Segment {
  from: Pt;
  to: Pt;
  /** The chip text, "{value} m". */
  value: string;
  chip?: Pt;
}

const L = STAGE.length;
const W = STAGE.width;
const CY = W / 2;
const GOAL_TOP = CY - LAW1.goalWidth / 2;
const GOAL_BOTTOM = CY + LAW1.goalWidth / 2;
const PEN_TOP = CY - LAW1.penaltyAreaWidth / 2;
const PEN_BOTTOM = CY + LAW1.penaltyAreaWidth / 2;
const GA_TOP = CY - LAW1.goalAreaWidth / 2;
const GA_BOTTOM = CY + LAW1.goalAreaWidth / 2;
const PEN_LINE = L - LAW1.penaltyAreaDepth;
const GA_LINE = L - LAW1.goalAreaDepth;
const MARK_X = L - LAW1.penaltyMarkDistance;

const withUnit = (value: number): string => `${fig(value)} m`;

/**
 * The dimension glyphs of a marking, at the right-hand end (the halfway line has none: the Law gives
 * it no length). Each segment's value text is the Law's figure, never computed from the drawing.
 */
export function segments(id: MarkingId): readonly Segment[] {
  switch (id) {
    case "halfway-line":
      return [];
    case "centre-circle":
      return [
        {
          from: { x: L / 2, y: CY },
          to: { x: L / 2 + LAW1.centreCircleRadius, y: CY },
          value: withUnit(LAW1.centreCircleRadius),
        },
      ];
    case "penalty-area":
      return [
        {
          from: { x: PEN_LINE, y: PEN_TOP - 3 },
          to: { x: L, y: PEN_TOP - 3 },
          value: withUnit(LAW1.penaltyAreaDepth),
        },
        {
          from: { x: PEN_LINE + 2.5, y: PEN_TOP },
          to: { x: PEN_LINE + 2.5, y: PEN_BOTTOM },
          value: withUnit(LAW1.penaltyAreaWidth),
          chip: { x: PEN_LINE + 2.5, y: PEN_TOP + 7 },
        },
      ];
    case "goal-area":
      return [
        {
          from: { x: GA_LINE, y: GA_TOP - 2.5 },
          to: { x: L, y: GA_TOP - 2.5 },
          value: withUnit(LAW1.goalAreaDepth),
        },
        {
          from: { x: GA_LINE + 2.5, y: GA_TOP },
          to: { x: GA_LINE + 2.5, y: GA_BOTTOM },
          value: withUnit(LAW1.goalAreaWidth),
          chip: { x: GA_LINE + 2.5, y: GA_BOTTOM - 4 },
        },
      ];
    case "penalty-mark":
      return [
        {
          from: { x: MARK_X, y: CY },
          to: { x: L, y: CY },
          value: withUnit(LAW1.penaltyMarkDistance),
        },
      ];
    case "penalty-arc":
      return [
        {
          from: { x: MARK_X, y: CY },
          to: { x: MARK_X - LAW1.penaltyArcRadius, y: CY },
          value: withUnit(LAW1.penaltyArcRadius),
        },
      ];
    case "corner-arc":
      return [
        {
          from: { x: L, y: W },
          to: { x: L - LAW1.cornerArcRadius, y: W },
          value: withUnit(LAW1.cornerArcRadius),
        },
      ];
    case "goal":
      // Drawn between the posts. The height cannot be drawn from above, so it is in the readout only.
      return [
        {
          from: { x: L + 1, y: GOAL_TOP },
          to: { x: L + 1, y: GOAL_BOTTOM },
          value: withUnit(LAW1.goalWidth),
        },
      ];
  }
}

// ---------------------------------------------------------------------------------------------
// Where each marking is on the pitch: the trace outline, the hit test and an unambiguous probe.

const GEOMETRY: PitchGeometry = pitchGeometry(STAGE.length, STAGE.width);

interface RectLike {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * The three drawn sides of a box that stands on a goal line: the side on the goal line is the pitch
 * boundary, not part of the marking. The box on the left end starts at x 0, the one on the right ends
 * at the pitch length.
 */
function boxSides(r: RectLike): readonly [Pt, Pt, Pt, Pt] {
  const onLeft = r.x === 0;
  const inner = onLeft ? r.x + r.width : r.x;
  const goalLine = onLeft ? r.x : r.x + r.width;
  return [
    { x: goalLine, y: r.y },
    { x: inner, y: r.y },
    { x: inner, y: r.y + r.height },
    { x: goalLine, y: r.y + r.height },
  ];
}

const boxPath = (r: RectLike): string => {
  const [a, b, c, d] = boxSides(r);
  return `M${a.x} ${a.y}L${b.x} ${b.y}L${c.x} ${c.y}L${d.x} ${d.y}`;
};

const circlePath = (cx: number, cy: number, r: number): string =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

/**
 * The outline the Inkworks trace is drawn along, both ends of the pitch where the marking comes in
 * pairs. `ringM` is the radius, in metres, of the ring that stands for a penalty mark (a dot).
 */
export function traceD(id: MarkingId, ringM = 0.8): string {
  const g = GEOMETRY;
  switch (id) {
    case "halfway-line":
      return `M${g.halfwayLine.x1} ${g.halfwayLine.y1}L${g.halfwayLine.x2} ${g.halfwayLine.y2}`;
    case "centre-circle":
      return circlePath(g.centreCircle.cx, g.centreCircle.cy, g.centreCircle.r);
    case "penalty-area":
      return g.penaltyAreas.map(boxPath).join("");
    case "goal-area":
      return g.goalAreas.map(boxPath).join("");
    case "penalty-mark":
      return g.penaltyMarks.map((m) => circlePath(m.x, m.y, ringM)).join("");
    case "penalty-arc":
      return g.penaltyArcs.map((a) => a.d).join("");
    case "corner-arc":
      return g.cornerArcs.join("");
    case "goal":
      return g.goals.map((goal) => goal.d).join("");
  }
}

const dist = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.y - b.y);

function segmentDistance(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return dist(p, { x: a.x + t * dx, y: a.y + t * dy });
}

/** Distance to the three drawn sides of a box on a goal line. */
function boxDistance(p: Pt, r: RectLike): number {
  const [a, b, c, d] = boxSides(r);
  return Math.min(segmentDistance(p, a, b), segmentDistance(p, b, c), segmentDistance(p, c, d));
}

/** Distance to the whole outline of a rectangle (the goal: three posts-and-bar sides plus its mouth). */
function rectOutlineDistance(p: Pt, r: RectLike): number {
  const a = { x: r.x, y: r.y };
  const b = { x: r.x + r.width, y: r.y };
  const c = { x: r.x + r.width, y: r.y + r.height };
  const d = { x: r.x, y: r.y + r.height };
  return Math.min(
    segmentDistance(p, a, b),
    segmentDistance(p, b, c),
    segmentDistance(p, c, d),
    segmentDistance(p, d, a),
  );
}

const TAU = 2 * Math.PI;
const wrap = (angle: number): number => ((angle % TAU) + TAU) % TAU;

/** Distance from a point to a circular arc that runs from `from` to `to` through `mid`. */
function arcDistance(p: Pt, arc: Arc): number {
  const centre = { x: arc.cx, y: arc.cy };
  const angle = (q: Pt) => Math.atan2(q.y - arc.cy, q.x - arc.cx);
  const start = angle(arc.from);
  const span = wrap(angle(arc.to) - start);
  // The arc goes up in angle from `from` to `to` when `mid` lies inside that span, else down.
  const upward = wrap(angle(arc.mid) - start) <= span;
  const along = wrap(angle(p) - start);
  const inside = upward ? along <= span : along === 0 || along >= span;
  if (inside && dist(p, centre) > 0) return Math.abs(dist(p, centre) - arc.r);
  return Math.min(dist(p, arc.from), dist(p, arc.to));
}

/** Distance to the quarter circle of a corner arc: `sx`, `sy` point from the corner into the field. */
function cornerArcDistance(p: Pt, corner: Pt, sx: 1 | -1, sy: 1 | -1): number {
  const r = LAW1.cornerArcRadius;
  const inQuadrant = (p.x - corner.x) * sx >= 0 && (p.y - corner.y) * sy >= 0;
  if (inQuadrant && dist(p, corner) > 0) return Math.abs(dist(p, corner) - r);
  return Math.min(
    dist(p, { x: corner.x + sx * r, y: corner.y }),
    dist(p, { x: corner.x, y: corner.y + sy * r }),
  );
}

/** How far a point is from the nearest drawn line of a marking, in metres. */
export function distanceTo(id: MarkingId, p: Pt): number {
  const g = GEOMETRY;
  switch (id) {
    case "halfway-line":
      return segmentDistance(
        p,
        { x: g.halfwayLine.x1, y: g.halfwayLine.y1 },
        { x: g.halfwayLine.x2, y: g.halfwayLine.y2 },
      );
    case "centre-circle":
      return Math.abs(dist(p, { x: g.centreCircle.cx, y: g.centreCircle.cy }) - g.centreCircle.r);
    case "penalty-area":
      return Math.min(...g.penaltyAreas.map((r) => boxDistance(p, r)));
    case "goal-area":
      return Math.min(...g.goalAreas.map((r) => boxDistance(p, r)));
    case "penalty-mark":
      return Math.min(...g.penaltyMarks.map((m) => dist(p, m)));
    case "penalty-arc":
      return Math.min(...g.penaltyArcs.map((a) => arcDistance(p, a)));
    case "corner-arc":
      return Math.min(
        cornerArcDistance(p, { x: 0, y: 0 }, 1, 1),
        cornerArcDistance(p, { x: L, y: 0 }, -1, 1),
        cornerArcDistance(p, { x: L, y: W }, -1, -1),
        cornerArcDistance(p, { x: 0, y: W }, 1, -1),
      );
    case "goal":
      return Math.min(...g.goals.map((goal) => rectOutlineDistance(p, goal)));
  }
}

/**
 * The marking a tap at `p` selects: the nearest drawn marking of `order` within `reachM` metres
 * (the 24 px hit stroke is 12 px each side, converted to metres by the caller), else null. A tie
 * goes to the earlier marking in Law 1 order.
 */
export function nearestMarking(
  p: Pt,
  reachM: number,
  order: readonly MarkingId[] = MARKING_IDS,
): MarkingId | null {
  let best: MarkingId | null = null;
  let bestDistance = reachM;
  for (const id of order) {
    const d = distanceTo(id, p);
    if (d < bestDistance || (best === null && d <= reachM)) {
      best = id;
      bestDistance = d;
    }
  }
  return best;
}

/**
 * A point that lies on one marking and clear of every other (the test holds it 2.5 m away), at the right-hand
 * end: where the walker oracle taps. Kept next to the geometry so a change to either shows in the test.
 */
export function probe(id: MarkingId): Pt {
  switch (id) {
    case "halfway-line":
      return { x: L / 2, y: 6 };
    case "centre-circle":
      return { x: L / 2 + LAW1.centreCircleRadius, y: CY };
    case "penalty-area":
      return { x: PEN_LINE, y: PEN_TOP + 4 };
    case "goal-area":
      return { x: GA_LINE, y: GA_TOP + 3 };
    case "penalty-mark":
      return { x: MARK_X, y: CY };
    case "penalty-arc":
      return { x: MARK_X - LAW1.penaltyArcRadius, y: CY };
    case "corner-arc":
      return {
        x: L - LAW1.cornerArcRadius * Math.SQRT1_2,
        y: W - LAW1.cornerArcRadius * Math.SQRT1_2,
      };
    case "goal":
      return { x: L + 1, y: GOAL_TOP };
  }
}

/** The tap reach in screen pixels either side of a marking (a 24 px hit stroke). */
export const HIT_REACH_PX = 12;

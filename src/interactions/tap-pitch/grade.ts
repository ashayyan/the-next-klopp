// Grading and gap wording of `tap-pitch` (06-UI-SPEC "tap-pitch" items 6 and 7, D-18, D-20). Pure
// canonical-metre maths, no DOM: orientation is a view concern and never reaches this file. The
// component, the text version and the walker oracle all import it, so what the learner reads and
// what the oracle expects cannot drift apart (T-06-26).
import type { Pt } from "../../pitch/view.ts";
import type { TapPitchItem } from "../../schemas/lesson.ts";
import {
  type Attack,
  type Cell,
  cellCentre,
  cellOf,
  cellPolygon,
  sameCell,
  toFrame,
} from "./cells.ts";

/** Tolerance of a point answer when the item names none, in metres. */
export const DEFAULT_TOLERANCE_M = 5;

/** How the answer was given: a tap on the pitch, a grid cell, or a named zone of the text version. */
export type AnswerVia = "tap" | "cell" | "zone";

export interface TapResult {
  correct: boolean;
  /** Metres from the answer: the spot, or the nearest edge of the zone (0 inside it). */
  errorM: number;
  /** Metres beyond (positive) or short of (negative) the spot, in the attacking team's frame. */
  along: number;
  /** Metres towards the attacking team's right touchline (positive) or left (negative). */
  across: number;
  /** Where the gap line ends: the spot, or the nearest point of the zone's edge. */
  nearest: Pt;
  /** The point the answer was measured from (the tap, a cell centre or a zone centroid). */
  at: Pt;
  via: AnswerVia;
}

type Polygon = readonly (readonly [number, number])[];
type Answer = TapPitchItem["answer"];

export function attackOf(item: Pick<TapPitchItem, "attack">): Attack {
  return item.attack ?? "plus-x";
}

export function toleranceOf(item: Pick<TapPitchItem, "answer">): number {
  return item.answer.kind === "point"
    ? (item.answer.tolerance ?? DEFAULT_TOLERANCE_M)
    : DEFAULT_TOLERANCE_M;
}

const toPts = (polygon: Polygon): Pt[] => polygon.map(([x, y]) => ({ x, y }));

export function distance(a: Pt, b: Pt): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** The closest point of the segment a-b to p. */
function nearestOnSegment(p: Pt, a: Pt, b: Pt): Pt {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSq = dx * dx + dy * dy;
  if (lengthSq === 0) return a;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSq));
  return { x: a.x + t * dx, y: a.y + t * dy };
}

/** The closest point of a polygon's edge to p. */
export function nearestOnEdge(p: Pt, polygon: readonly Pt[]): Pt {
  let best: Pt = polygon[0] ?? p;
  let bestDistance = Number.POSITIVE_INFINITY;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length] ?? a;
    const q = nearestOnSegment(p, a, b);
    const d = distance(p, q);
    if (d < bestDistance) {
      bestDistance = d;
      best = q;
    }
  });
  return best;
}

/** True when p is inside the polygon or on its edge. */
export function insidePolygon(p: Pt, polygon: readonly Pt[]): boolean {
  if (distance(p, nearestOnEdge(p, polygon)) < 1e-9) return true;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[i];
    const b = polygon[j];
    if (!a || !b) continue;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

/** The area centroid of a polygon; the vertex mean when it has no area. */
export function polygonCentroid(polygon: readonly Pt[]): Pt {
  let area = 0;
  let cx = 0;
  let cy = 0;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length] ?? a;
    const cross = a.x * b.y - b.x * a.y;
    area += cross;
    cx += (a.x + b.x) * cross;
    cy += (a.y + b.y) * cross;
  });
  if (Math.abs(area) < 1e-9) {
    const n = Math.max(1, polygon.length);
    return {
      x: polygon.reduce((sum, p) => sum + p.x, 0) / n,
      y: polygon.reduce((sum, p) => sum + p.y, 0) / n,
    };
  }
  return { x: cx / (3 * area), y: cy / (3 * area) };
}

/** The share of a cell (0 to 1) inside a polygon, from a 10 x 10 grid of samples in the cell. */
export function cellShareInside(cell: Cell, attack: Attack, polygon: readonly Pt[]): number {
  const corners = cellPolygon(cell, attack);
  const [first, , third] = corners;
  if (!first || !third) return 0;
  const x0 = Math.min(first.x, third.x);
  const x1 = Math.max(first.x, third.x);
  const y0 = Math.min(first.y, third.y);
  const y1 = Math.max(first.y, third.y);
  const steps = 10;
  let inside = 0;
  for (let i = 0; i < steps; i += 1) {
    for (let j = 0; j < steps; j += 1) {
      const p = {
        x: x0 + ((i + 0.5) / steps) * (x1 - x0),
        y: y0 + ((j + 0.5) / steps) * (y1 - y0),
      };
      if (insidePolygon(p, polygon)) inside += 1;
    }
  }
  return inside / (steps * steps);
}

function measure(
  answer: Answer,
  at: Pt,
  attack: Attack,
): Omit<TapResult, "correct" | "via" | "at"> {
  if (answer.kind === "point") {
    const spot = { x: answer.x, y: answer.y };
    const from = toFrame(at, attack);
    const to = toFrame(spot, attack);
    return {
      errorM: distance(at, spot),
      along: from.along - to.along,
      across: from.side - to.side,
      nearest: spot,
    };
  }
  const polygon = toPts(answer.polygon);
  if (insidePolygon(at, polygon)) return { errorM: 0, along: 0, across: 0, nearest: at };
  const nearest = nearestOnEdge(at, polygon);
  const from = toFrame(at, attack);
  const to = toFrame(nearest, attack);
  return {
    errorM: distance(at, nearest),
    along: from.along - to.along,
    across: from.side - to.side,
    nearest,
  };
}

/**
 * Grades a tap in canonical metres (D-18): a point answer is correct within its tolerance, a zone
 * answer when the tap is inside the polygon (edge included).
 */
export function gradeTap(item: TapPitchItem, tap: Pt): TapResult {
  const attack = attackOf(item);
  const measured = measure(item.answer, tap, attack);
  const correct =
    item.answer.kind === "point"
      ? measured.errorM <= toleranceOf(item)
      : insidePolygon(tap, toPts(item.answer.polygon));
  return { ...measured, correct, at: tap, via: "tap" };
}

/**
 * Grades a grid cell of the text version. A point answer is correct when the cell holds the spot or
 * its centre is within the tolerance; a zone answer when at least half the cell is inside the zone.
 * The gap is measured from the cell centre.
 */
export function gradeCell(item: TapPitchItem, cell: Cell): TapResult {
  const attack = attackOf(item);
  const centre = cellCentre(cell, attack);
  const measured = measure(item.answer, centre, attack);
  const correct =
    item.answer.kind === "point"
      ? sameCell(cell, cellOf({ x: item.answer.x, y: item.answer.y }, attack)) ||
        measured.errorM <= toleranceOf(item)
      : cellShareInside(cell, attack, toPts(item.answer.polygon)) >= 0.5;
  return { ...measured, correct, at: centre, via: "cell" };
}

/**
 * Grades a named zone of the text version. The zone is correct when it holds the spot (or its centre
 * is within the tolerance of it), or, for a zone answer, when its centre lies inside the answer.
 * The gap is measured from the chosen zone's centre.
 */
export function gradeZone(item: TapPitchItem, zoneId: string): TapResult | null {
  const zone = item.zones?.find((z) => z.id === zoneId);
  if (!zone) return null;
  const attack = attackOf(item);
  const polygon = toPts(zone.polygon);
  const centre = polygonCentroid(polygon);
  const measured = measure(item.answer, centre, attack);
  const correct =
    item.answer.kind === "point"
      ? insidePolygon({ x: item.answer.x, y: item.answer.y }, polygon) ||
        measured.errorM <= toleranceOf(item)
      : insidePolygon(centre, toPts(item.answer.polygon));
  return { ...measured, correct, at: centre, via: "zone" };
}

/** The answer's own point: the spot, or the centre of the zone. What the oracle aims at. */
export function answerCentre(item: TapPitchItem): Pt {
  return item.answer.kind === "point"
    ? { x: item.answer.x, y: item.answer.y }
    : polygonCentroid(toPts(item.answer.polygon));
}

const metres = (n: number): string => `${Math.round(n)} m`;
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * The gap in words (UI-SPEC item 6), rounded to whole metres with "About". Directions are for the
 * attacking team the prompt names, so they hold in both attack directions and both orientations.
 */
export function describeGap(result: TapResult, item: TapPitchItem): string {
  if (item.answer.kind === "zone") {
    if (result.correct) return "Inside the zone.";
    // A cell whose centre is in the zone but under half of it is wrong with a gap of 0 (WR-B06).
    if (result.errorM === 0) return "Only part of that area is in the zone.";
    if (Math.round(result.errorM) === 0) return "Just outside the zone.";
    return `About ${metres(result.errorM)} outside the zone.`;
  }
  if (result.correct) {
    if (result.via === "cell") return "That area holds the spot.";
    if (result.via === "zone") return "That zone holds the spot.";
    return `Within ${toleranceOf(item)} m of the spot.`;
  }
  // Distances read in whole metres but are graded exactly: a miss that rounds to the tolerance or less
  // must not read as a distance inside it (WR-B06).
  const tol = toleranceOf(item);
  const d =
    Math.round(result.errorM) <= tol ? `just over ${tol} m` : `about ${metres(result.errorM)}`;
  const along = Math.abs(result.along);
  const across = Math.abs(result.across);
  if (along >= 2 * across) {
    return `${cap(d)} ${result.along < 0 ? "short of" : "beyond"} the spot.`;
  }
  if (across >= 2 * along) {
    return `${cap(d)} towards the ${result.across < 0 ? "left" : "right"} touchline.`;
  }
  return `${cap(d)} from the spot.`;
}

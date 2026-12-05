// Grading and wording of `arrange-shape` (06-UI-SPEC "arrange-shape" items 5 and 6, D-18, D-47).
// Pure canonical-metre maths, no DOM. The component, the text version, the content validator and the
// walker oracle all import it, so what the learner reads and what the oracle expects cannot drift
// apart (T-06-26).
import type { Pt } from "../../pitch/view.ts";
import type { ArrangeShapeItem } from "../../schemas/lesson.ts";
import {
  type Attack,
  CELL_LENGTH_M,
  CELL_WIDTH_M,
  type Cell,
  cellCentre,
  cellName,
  cellOf,
} from "../tap-pitch/cells.ts";
import { distance, insidePolygon, nearestOnEdge } from "../tap-pitch/grade.ts";
import { feasibleWithin, minSumAssignment } from "./match.ts";

/** Tolerance when the item names none, in metres (06-UI-SPEC: default 4). */
export const DEFAULT_TOLERANCE_M = 4;
/** The most numbered callouts one screen carries (D-47). */
export const MAX_CALLOUTS = 3;
/** The text version's tolerance: half a grid-cell diagonal, so a cell holding the spot counts. */
export const TEXT_TOLERANCE_M = Math.round((Math.hypot(CELL_LENGTH_M, CELL_WIDTH_M) / 2) * 10) / 10;
/** What the text version adds under its count line (06-UI-SPEC item 6). */
export const TEXT_VERSION_NOTE =
  "In the text version, a grid cell counts if the spot is inside it.";

export function toleranceOf(item: Pick<ArrangeShapeItem, "tolerance">): number {
  return item.tolerance ?? DEFAULT_TOLERANCE_M;
}

export function attackOf(item: Pick<ArrangeShapeItem, "attack">): Attack {
  return item.attack ?? "plus-x";
}

/** One disc and the spot the display pairs it with. */
export interface ShapePair {
  playerId: string;
  label: string;
  /** Where the disc stands (a cell centre in the text version). */
  at: Pt;
  /** The spot it is joined to by the display assignment. */
  target: Pt;
  /** Metres between the disc and that spot. */
  distance: number;
  within: boolean;
}

export interface ShapeResult {
  /** A perfect one-to-one matching within the tolerance exists. */
  correct: boolean;
  /** The tolerance that counted, in metres. */
  tolerance: number;
  /** One entry per player, in the item's player order. */
  pairs: ShapePair[];
  /** Pairs of the display assignment within the tolerance. */
  withinCount: number;
  /** True for the text version: cell centres, widened tolerance. */
  text: boolean;
}

/** The positions of an item's players, in player order (a missing id keeps its start). */
export function positionsOf(item: ArrangeShapeItem, by: Readonly<Record<string, Pt>>): Pt[] {
  return item.players.map((p) => by[p.id] ?? { x: p.x, y: p.y });
}

export function startPositions(item: ArrangeShapeItem): Record<string, Pt> {
  return Object.fromEntries(item.players.map((p) => [p.id, { x: p.x, y: p.y }]));
}

function grade(
  item: ArrangeShapeItem,
  positions: readonly Pt[],
  tolerance: number,
  text: boolean,
): ShapeResult {
  const targets = item.targets.map((t) => ({ x: t.x, y: t.y }));
  const correct = feasibleWithin(positions, targets, tolerance);
  // A correct shape is drawn with an assignment that keeps every pair inside the tolerance.
  const assigned = minSumAssignment(positions, targets, correct ? tolerance : undefined);
  const pairs: ShapePair[] = item.players.map((player, i) => {
    const at = positions[i] as Pt;
    const target = targets[assigned[i] ?? i] as Pt;
    const distance = Math.hypot(at.x - target.x, at.y - target.y);
    return {
      playerId: player.id,
      label: player.label,
      at,
      target,
      distance,
      within: distance <= tolerance,
    };
  });
  return {
    correct,
    tolerance,
    pairs,
    withinCount: pairs.filter((p) => p.within).length,
    text,
  };
}

/** Grades the discs where the learner left them (canonical metres, by player id). */
export function gradeShape(item: ArrangeShapeItem, by: Readonly<Record<string, Pt>>): ShapeResult {
  return grade(item, positionsOf(item, by), toleranceOf(item), false);
}

/**
 * Grades the text version: each player's grid cell stands for its centre, and the tolerance is half
 * a cell diagonal, so a cell that holds the spot always counts.
 */
export function gradeShapeCells(
  item: ArrangeShapeItem,
  cells: Readonly<Record<string, Cell>>,
): ShapeResult {
  const attack = attackOf(item);
  const centres = item.players.map((p) => {
    const cell = cells[p.id] ?? cellOf({ x: p.x, y: p.y }, attack);
    return cellCentre(cell, attack);
  });
  return grade(item, centres, TEXT_TOLERANCE_M, true);
}

/** Metres without a trailing zero: 4, 12.2. */
export function metresText(m: number): string {
  return String(Math.round(m * 10) / 10);
}

/** Line 2 of the feedback panel (06-UI-SPEC item 5). */
export function countLine(result: ShapeResult): string {
  return `${result.withinCount} of ${result.pairs.length} players within ${metresText(result.tolerance)} m of a spot.`;
}

/** One numbered callout: a player over the tolerance, with the words the list under the pitch reads. */
export interface ShapeCallout {
  /** 1, 2 or 3, largest gap first. */
  n: number;
  playerId: string;
  label: string;
  /** Where the disc stands and the spot it is paired with, canonical metres. */
  at: Pt;
  target: Pt;
  /** "Number 5: about 12 m from the spot." (whole metres; at most 8 words after the list number). */
  text: string;
}

/**
 * The callouts of a checked shape (D-47): none when every player is within the tolerance, one each
 * for one to three misses, and only the three largest gaps beyond that. Ties keep player order.
 */
export function calloutsOf(result: ShapeResult): ShapeCallout[] {
  return result.pairs
    .map((pair, order) => ({ pair, order }))
    .filter(({ pair }) => !pair.within)
    .sort((a, b) => b.pair.distance - a.pair.distance || a.order - b.order)
    .slice(0, MAX_CALLOUTS)
    .map(({ pair }, i) => ({
      n: i + 1,
      playerId: pair.playerId,
      label: pair.label,
      at: pair.at,
      target: pair.target,
      // Whole metres are read, but the grade is exact: a miss that rounds to the tolerance says so (WR-B06).
      text:
        Math.round(pair.distance) <= result.tolerance
          ? `Number ${pair.label}: just over ${metresText(result.tolerance)} m from the spot.`
          : `Number ${pair.label}: about ${Math.round(pair.distance)} m from the spot.`,
    }));
}

/** One player and the zone its disc must stand in, after a zone check. */
export interface ZonePair {
  playerId: string;
  label: string;
  /** The zone id the player names, and its label for the read-out. */
  zone: string;
  zoneLabel: string;
  /** Where the disc stands (a cell centre in the text version). */
  at: Pt;
  inside: boolean;
}

export interface ZoneResult {
  /** Every disc inside the polygon its zone names. */
  correct: boolean;
  pairs: ZonePair[];
  withinCount: number;
  /** True for the text version: cell centres stand for the disc. */
  text: boolean;
}

/** The middle of a zone polygon: the mean of its vertices, so a rectangle's centroid is its centre. */
export function zoneCentroid(polygon: readonly Pt[]): Pt {
  const sum = polygon.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / polygon.length, y: sum.y / polygon.length };
}

function gradeZonePositions(
  item: ArrangeShapeItem,
  positions: readonly Pt[],
  text: boolean,
): ZoneResult {
  const byId = new Map((item.zones ?? []).map((z) => [z.id, z]));
  const pairs: ZonePair[] = item.players.map((player, i) => {
    const zone = byId.get(player.zone ?? "");
    const at = positions[i] as Pt;
    const polygon = zone ? zone.polygon.map(([x, y]) => ({ x, y })) : null;
    return {
      playerId: player.id,
      label: player.label,
      zone: player.zone ?? "",
      zoneLabel: zone?.label ?? "",
      at,
      inside: polygon ? insidePolygon(at, polygon) : false,
    };
  });
  const withinCount = pairs.filter((p) => p.inside).length;
  return { correct: withinCount === pairs.length, pairs, withinCount, text };
}

/**
 * Grades a zone item (08.1-15, UI-SPEC E6): correct when every disc lies inside the polygon of the
 * zone its player names, the edge included. Positions are canonical metres by player id.
 */
export function gradeZones(item: ArrangeShapeItem, by: Readonly<Record<string, Pt>>): ZoneResult {
  return gradeZonePositions(item, positionsOf(item, by), false);
}

/** The text version's zone grade: each player's grid cell stands for its centre. */
export function gradeZoneCells(
  item: ArrangeShapeItem,
  cells: Readonly<Record<string, Cell>>,
): ZoneResult {
  const attack = attackOf(item);
  const centres = item.players.map((p) => {
    const cell = cells[p.id] ?? cellOf({ x: p.x, y: p.y }, attack);
    return cellCentre(cell, attack);
  });
  return gradeZonePositions(item, centres, true);
}

/** True when a zone item starts already correct, in the main or the text version. */
export function startsSolvedZones(item: ArrangeShapeItem): boolean {
  return gradeZones(item, startPositions(item)).correct || gradeZoneCells(item, {}).correct;
}

/** True when the item grades by zones: it carries a zones list. */
export function isZoneItem(item: ArrangeShapeItem): boolean {
  return Array.isArray(item.zones) && item.zones.length > 0;
}

/** Line 2 of the zone feedback panel: "7 of 11 players in their zone". */
export function zoneCountLine(result: { withinCount: number; pairs: readonly unknown[] }): string {
  return `${result.withinCount} of ${result.pairs.length} players in their zone`;
}

/**
 * A zone grade in the shape-result shape (08.1-15): `within` is inside-the-zone, `distance` the
 * metres the disc stands outside the zone's edge (0 inside), and `target` the zone centroid, so a
 * gap line points from a wrong disc toward the middle of its zone. Every consumer of the shape
 * machinery — gap lines, answer notation, the answer payload's errorM — keeps one honest meaning.
 */
export function zoneResultAsShape(item: ArrangeShapeItem, result: ZoneResult): ShapeResult {
  const byId = new Map((item.zones ?? []).map((z) => [z.id, z]));
  const pairs: ShapePair[] = result.pairs.map((pair) => {
    const zone = byId.get(pair.zone);
    const polygon = zone ? zone.polygon.map(([x, y]) => ({ x, y })) : null;
    const target = polygon ? zoneCentroid(polygon) : pair.at;
    const gap = polygon && !pair.inside ? distance(pair.at, nearestOnEdge(pair.at, polygon)) : 0;
    return {
      playerId: pair.playerId,
      label: pair.label,
      at: pair.at,
      target,
      distance: gap,
      within: pair.inside,
    };
  });
  return {
    correct: result.correct,
    tolerance: 0,
    pairs,
    withinCount: result.withinCount,
    text: result.text,
  };
}

/**
 * True when the item is already solved before the learner does anything, in the main version (the
 * start positions) or in the text version (the cells the start positions stand in). The content
 * validator refuses such an item: "Check shape" must never be correct on the first press.
 */
export function startsSolved(item: ArrangeShapeItem): boolean {
  return gradeShape(item, startPositions(item)).correct || gradeShapeCells(item, {}).correct;
}

/** The cell a disc stands in, named for the attacking team: "Final third, left of centre". */
export function cellNameOf(p: Pt, attack: Attack): string {
  return cellName(cellOf(p, attack));
}

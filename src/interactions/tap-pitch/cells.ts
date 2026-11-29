// The named grid of `tap-pitch` (06-UI-SPEC "Grid cells for both fallbacks", D-18): 6 columns along
// the length (17.5 m each) and 4 rows across the width (17 m each), named for the team the prompt
// says is attacking. Columns run from that team's own goal line; rows from that team's left
// touchline. Everything here works in canonical metres and is pure: the component, the text version
// and the walker oracle all import it, so a cell has one name everywhere (CONT-03, no drift).
import type { Pt } from "../../pitch/view.ts";

export type Attack = "plus-x" | "minus-x";

const LENGTH = 105;
const WIDTH = 68;

/** Column names from the attacking team's own goal line. */
export const CELL_COLUMNS = [
  "Own box area",
  "Own third",
  "Own half, near halfway",
  "Opposition half, near halfway",
  "Final third",
  "Opposition box area",
] as const;

/** Row names from the attacking team's left touchline. */
export const CELL_ROWS = ["left wing", "left of centre", "right of centre", "right wing"] as const;

export const CELL_LENGTH_M = LENGTH / CELL_COLUMNS.length;
export const CELL_WIDTH_M = WIDTH / CELL_ROWS.length;

/** One grid cell in the attacking team's frame: `col` along the attack, `row` from its left touchline. */
export interface Cell {
  col: number;
  row: number;
}

/** A canonical point as (along the attack, from the attacking team's left touchline). */
export function toFrame(p: Pt, attack: Attack): { along: number; side: number } {
  return attack === "plus-x"
    ? { along: p.x, side: p.y }
    : { along: LENGTH - p.x, side: WIDTH - p.y };
}

/** The inverse of `toFrame`. */
export function fromFrame(along: number, side: number, attack: Attack): Pt {
  return attack === "plus-x" ? { x: along, y: side } : { x: LENGTH - along, y: WIDTH - side };
}

function clampIndex(value: number, count: number): number {
  return Math.min(count - 1, Math.max(0, Math.floor(value)));
}

/** The cell holding `p`. A point in the run-off belongs to the nearest edge cell. */
export function cellOf(p: Pt, attack: Attack): Cell {
  const { along, side } = toFrame(p, attack);
  return {
    col: clampIndex(along / CELL_LENGTH_M, CELL_COLUMNS.length),
    row: clampIndex(side / CELL_WIDTH_M, CELL_ROWS.length),
  };
}

/** The canonical centre of a cell. */
export function cellCentre(cell: Cell, attack: Attack): Pt {
  return fromFrame((cell.col + 0.5) * CELL_LENGTH_M, (cell.row + 0.5) * CELL_WIDTH_M, attack);
}

/** "{column}, {row}", for example "Final third, left of centre". */
export function cellName(cell: Cell): string {
  return `${CELL_COLUMNS[cell.col] ?? ""}, ${CELL_ROWS[cell.row] ?? ""}`;
}

/** The four corners of a cell in canonical metres, in drawing order. */
export function cellPolygon(cell: Cell, attack: Attack): Pt[] {
  const a0 = cell.col * CELL_LENGTH_M;
  const a1 = (cell.col + 1) * CELL_LENGTH_M;
  const s0 = cell.row * CELL_WIDTH_M;
  const s1 = (cell.row + 1) * CELL_WIDTH_M;
  return [
    fromFrame(a0, s0, attack),
    fromFrame(a1, s0, attack),
    fromFrame(a1, s1, attack),
    fromFrame(a0, s1, attack),
  ];
}

/** Every cell, column by column. */
export function allCells(): Cell[] {
  return CELL_COLUMNS.flatMap((_, col) => CELL_ROWS.map((__, row) => ({ col, row })));
}

/** True when two cells are the same one. */
export function sameCell(a: Cell, b: Cell): boolean {
  return a.col === b.col && a.row === b.row;
}

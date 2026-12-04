// The answers of the Watch Gym pitch panel (08-11, UI-SPEC "Watch Gym player" items 4-6, D-32): what
// the learner picked, how it is graded, which attempt it becomes and what the reveal says. Pure: no
// React, DOM, Dexie or zod, so the panel, the player, the unit tests and the walker oracle import one
// module and cannot drift apart. Grading reuses the tap-pitch grader and cells (D-32): a `tap-point`
// is graded in metres by `gradeTap` (pointer) or `gradeCell` (the Text version's area and side), a
// `pick-zone` answer by membership of the mission's answer cells, a `pick-player` answer by entity id.
import {
  type Attack,
  CELL_COLUMNS,
  CELL_ROWS,
  type Cell,
  cellName,
} from "../interactions/tap-pitch/cells.ts";
import {
  gradeCell,
  gradeTap,
  type TapResult,
  toleranceOf,
} from "../interactions/tap-pitch/grade.ts";
import type { Pt } from "../pitch/view.ts";
import type { TapPitchItem } from "../schemas/lesson.ts";
import type { MissionAnswer, MissionQuestion } from "../schemas/watchGym.ts";
import type { AnswerOutcome } from "./attempt.ts";

export type ZoneAnswer = Extract<MissionAnswer, { kind: "pick-zone" }>;
export type PlayerAnswer = Extract<MissionAnswer, { kind: "pick-player" }>;

export const REVEAL_CORRECT = "Correct";
export const REVEAL_MISS = "Common mix-up — here is the answer";
/** Line 1 after "Show the answer" (no icon): the same words as review mode. */
export const REVEAL_SHOWN = "Here is the answer.";

/**
 * The tap-pitch item of a `tap-point` question (its spot and tolerance in canonical metres), so the
 * panel draws and grades with the tap-pitch board and grader; null for any other answer kind.
 */
export function missionAnswerToTapItem(question: MissionQuestion): TapPitchItem | null {
  const { answer } = question;
  if (answer.kind !== "tap-point") return null;
  return {
    id: question.id,
    type: "tap-pitch",
    question: question.prompt,
    answer: { kind: "point", x: answer.x, y: answer.y, tolerance: answer.tolerance },
    explanation: question.revealText,
  };
}

/** `c<col>-r<row>`, the cell id the mission schema and the attempt `choiceId` use. */
export function cellId(cell: Cell): string {
  return `c${cell.col}-r${cell.row}`;
}

/** The cell of a `c<col>-r<row>` id, or null for any other text. */
export function parseCellId(id: string): Cell | null {
  const m = /^c([0-5])-r([0-3])$/.exec(id);
  return m ? { col: Number(m[1]), row: Number(m[2]) } : null;
}

/** The answer cells of a `pick-zone` question. */
export function answerCells(answer: ZoneAnswer): Cell[] {
  return answer.cells.map(parseCellId).filter((c): c is Cell => c !== null);
}

export function zoneAttack(answer: ZoneAnswer): Attack {
  return answer.attack ?? "plus-x";
}

/** One row of the `pick-zone` Text version: a named zone and the grid cells it covers. */
export interface ZoneOption {
  id: string;
  label: string;
  cells: Cell[];
}

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

function rowCells(row: number): Cell[] {
  return CELL_COLUMNS.map((_, col) => ({ col, row }));
}

function columnCells(col: number): Cell[] {
  return CELL_ROWS.map((_, row) => ({ col, row }));
}

/** True when `cells` is exactly a union of whole groups, each group listed by `groupOf`. */
function isUnionOf(answer: Set<string>, groups: Cell[][]): boolean {
  const covered = groups.filter((g) => g.every((c) => answer.has(cellId(c))));
  const size = covered.reduce((n, g) => n + g.length, 0);
  return covered.length > 0 && size === answer.size;
}

/**
 * The names the `pick-zone` Text version lists (UI-SPEC "a radio list of zone names"), from the same
 * 6 x 4 grid the pitch draws: the four rows ("Left wing" … "Right wing") when the answer is whole
 * rows (a "which flank" question), the six columns when it is whole columns, else every cell by its
 * "{column}, {row}" name. The answer's shape picks the vocabulary, never the answer itself: every
 * row (or column) is listed.
 */
export function zoneOptions(answer: ZoneAnswer): ZoneOption[] {
  const set = new Set(answerCells(answer).map(cellId));
  const rows = CELL_ROWS.map((_, row) => rowCells(row));
  if (isUnionOf(set, rows)) {
    return rows.map((cells, row) => ({
      id: `row-${row}`,
      label: cap(CELL_ROWS[row] ?? ""),
      cells,
    }));
  }
  const columns = CELL_COLUMNS.map((_, col) => columnCells(col));
  if (isUnionOf(set, columns)) {
    return columns.map((cells, col) => ({
      id: `col-${col}`,
      label: CELL_COLUMNS[col] ?? "",
      cells,
    }));
  }
  return CELL_COLUMNS.flatMap((_, col) =>
    CELL_ROWS.map((__, row) => {
      const cell = { col, row };
      return { id: cellId(cell), label: cellName(cell), cells: [cell] };
    }),
  );
}

/** What the learner has picked on the panel or in the Text version, before "Check answer". */
export type PanelPick =
  /** A tap on the pitch (`tap-point`). */
  | { kind: "tap"; tap: Pt }
  /** An area and a side of the Text version (`tap-point`), graded as that cell. */
  | { kind: "cell"; cell: Cell }
  /** A tapped cell, or a named zone of the Text version (`pick-zone`). */
  | { kind: "zone"; cells: Cell[]; optionId?: string }
  /** A tapped disc, or a player of the Text version (`pick-player`). */
  | { kind: "player"; entity: string };

/** A checked (or shown) answer: what the panel draws and the reveal says. */
export type PanelAnswer =
  | { kind: "tap"; tap: Pt; result: TapResult }
  | { kind: "zone"; cells: Cell[]; correct: boolean }
  | { kind: "player"; entity: string; correct: boolean }
  /** "Show the answer": nothing was graded. */
  | { kind: "shown" };

/**
 * Grades a pick against the question. A pick of another kind than the question asks is a bug and
 * throws. A zone is correct when every cell it covers is an answer cell (one tapped cell, or a
 * whole named row of the Text version).
 */
export function gradePick(question: MissionQuestion, pick: PanelPick): PanelAnswer {
  const { answer } = question;
  if (answer.kind === "tap-point" && (pick.kind === "tap" || pick.kind === "cell")) {
    const item = missionAnswerToTapItem(question) as TapPitchItem;
    const result = pick.kind === "tap" ? gradeTap(item, pick.tap) : gradeCell(item, pick.cell);
    return { kind: "tap", tap: result.at, result };
  }
  if (answer.kind === "pick-zone" && pick.kind === "zone") {
    const set = new Set(answer.cells);
    const correct = pick.cells.length > 0 && pick.cells.every((c) => set.has(cellId(c)));
    return { kind: "zone", cells: pick.cells, correct };
  }
  if (answer.kind === "pick-player" && pick.kind === "player") {
    return { kind: "player", entity: pick.entity, correct: pick.entity === answer.entity };
  }
  throw new RangeError(
    `Question “${question.id}” takes a ${answer.kind} answer, not a ${pick.kind}.`,
  );
}

/** True for a graded, correct answer; "shown" is never correct. */
export function isCorrect(answer: PanelAnswer): boolean {
  if (answer.kind === "shown") return false;
  return answer.kind === "tap" ? answer.result.correct : answer.correct;
}

/**
 * The attempt outcome of an answer (08-07 mapping): a tap carries the point and the gap in metres, a
 * zone the id of its first cell, a player the entity id, "shown" neither.
 */
export function outcomeOf(answer: PanelAnswer): AnswerOutcome {
  switch (answer.kind) {
    case "tap":
      return {
        kind: "tap",
        tap: { x: answer.tap.x, y: answer.tap.y },
        errorM: answer.result.errorM,
        correct: answer.result.correct,
      };
    case "zone": {
      const first = answer.cells[0];
      return { kind: "zone", cell: first ? cellId(first) : "", correct: answer.correct };
    }
    case "player":
      return { kind: "player", entity: answer.entity, correct: answer.correct };
    case "shown":
      return { kind: "shown" };
  }
}

/**
 * "About {d} m from the spot." in whole metres. A miss that rounds to the tolerance or less is shown
 * rounded up, so a graded miss never reads as a distance inside the tolerance (tap-pitch WR-B06).
 */
export function gapLine(errorM: number, toleranceM: number): string {
  let d = Math.round(errorM);
  if (d <= toleranceM) d = Math.ceil(errorM);
  if (d <= toleranceM) d = Math.floor(toleranceM) + 1;
  return `About ${d} m from the spot.`;
}

export type RevealVerdict = "correct" | "miss" | "shown";

/** The first two lines of the reveal (UI-SPEC item 6): the verdict and the gap or the answer named. */
export interface RevealCopy {
  verdict: RevealVerdict;
  /** Line 1. */
  verdictText: string;
  /** Line 2, or null when there is none (a correct tap, or a shown tap). */
  detail: string | null;
  /** True when line 2 is the gap in metres (tap-point). */
  gap: boolean;
}

/**
 * The reveal lines of an answer. Line 2 is the gap for a missed `tap-point` (left out when correct
 * or shown), "The answer is the {zone name}." for `pick-zone` and "The answer is {player label}." for
 * `pick-player` (`playerLabel` is the answer entity's label; without it the line is left out).
 */
export function revealCopy(
  question: MissionQuestion,
  answer: PanelAnswer,
  playerLabel?: string | null,
): RevealCopy {
  const verdict: RevealVerdict =
    answer.kind === "shown" ? "shown" : isCorrect(answer) ? "correct" : "miss";
  const verdictText =
    verdict === "shown" ? REVEAL_SHOWN : verdict === "correct" ? REVEAL_CORRECT : REVEAL_MISS;
  const q = question.answer;
  let detail: string | null = null;
  let gap = false;
  if (q.kind === "tap-point") {
    if (answer.kind === "tap" && !answer.result.correct) {
      detail = gapLine(answer.result.errorM, q.tolerance);
      gap = true;
    }
  } else if (q.kind === "pick-zone") {
    detail = `The answer is the ${q.zoneName}.`;
  } else if (q.kind === "pick-player") {
    detail = playerLabel ? `The answer is ${playerLabel}.` : null;
  }
  return { verdict, verdictText, detail, gap };
}

/** The tolerance a `tap-point` question allows, in metres (0 for other kinds). */
export function toleranceOfQuestion(question: MissionQuestion): number {
  const item = missionAnswerToTapItem(question);
  return item ? toleranceOf(item) : 0;
}

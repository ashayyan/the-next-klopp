// The one classification rule of Start Here (D-20, RESEARCH Pattern 1). Pure: no React, Dexie or
// zod, so the map, the "Skip to the quick check" offer (07-18) and the tests read the same table, and
// home can import it without growing the shell chunk.
//
// A cell is what one answered item says: S sure and right, G right but half guessing, M sure and
// wrong (a likely mix-up), W wrong and half guessing, N "Not sure yet". A concept is judged by its
// items together. Nothing here is a score: three states and a "not checked yet".

export type Cell = "S" | "G" | "M" | "W" | "N";
export type ConceptState = "known" | "shaky" | "new" | "not-checked";

/** The cell of one answer. "Not sure yet" is N whatever else was true. */
export function cellOf(answer: {
  notSureYet: boolean;
  correct: boolean;
  confidence: "sure" | "guess" | null;
}): Cell {
  if (answer.notSureYet) return "N";
  if (answer.correct) return answer.confidence === "sure" ? "S" : "G";
  return answer.confidence === "sure" ? "M" : "W";
}

/**
 * The state of a concept from the latest cell of each of its items (D-20 for n items). Known: every
 * item is S. New: every item is W or N. Anything else, a right answer that was a guess, a sure
 * mistake or a mix, is shaky. No answered item is not-checked.
 */
export function classifyConcept(cells: readonly Cell[]): ConceptState {
  if (cells.length === 0) return "not-checked";
  if (cells.every((cell) => cell === "S")) return "known";
  if (cells.every((cell) => cell === "W" || cell === "N")) return "new";
  return "shaky";
}

/** True when any cell is a sure mistake: the popover says so once, calmly (07-08), never an alarm. */
export function misconception(cells: readonly Cell[]): boolean {
  return cells.includes("M");
}

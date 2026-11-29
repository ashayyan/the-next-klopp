// The lines of a concept popover that say what the learner answered (D-21, 07-UI-SPEC "Placement
// map" 5): one line per answered item of the concept, in the file's order. Pure, so the lines are
// unit-tested without a page. A line never says right or wrong: it says what was chosen and how sure.
// An id the stored row holds but the build does not know is skipped (T-07-50).
import type { PlacementValue } from "../progress/schema.ts";
import type { Cell } from "./classify.ts";
import { youChose, youChoseNotSureYet, youMarkedPitch } from "./copy.ts";

/** The part of a placement item these lines read. */
export interface AnswerItem {
  id: string;
  concept: string;
  options?: readonly { id: string; label: string }[];
}

const SURE: ReadonlySet<Cell> = new Set<Cell>(["S", "M"]);

/** One line per answered item of `concept`. */
export function answerLines(
  concept: string,
  value: PlacementValue,
  items: readonly AnswerItem[],
): string[] {
  const lines: string[] = [];
  for (const item of items) {
    if (item.concept !== concept) continue;
    const entry = Object.hasOwn(value.latest, item.id) ? value.latest[item.id] : undefined;
    if (!entry) continue;
    if (entry.cell === "N") {
      lines.push(youChoseNotSureYet());
      continue;
    }
    const sure = SURE.has(entry.cell);
    if (item.options === undefined) {
      lines.push(youMarkedPitch(sure));
      continue;
    }
    const option = item.options.find((o) => o.id === entry.choiceId);
    if (option) lines.push(youChose(option.label, sure));
  }
  return lines;
}

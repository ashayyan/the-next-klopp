// What the stored placement row means (D-23, D-24). The row holds the latest cell of each item and the
// learner's overrides; a concept's state is derived on every read, never stored, so a later change to
// the rule table needs no migration (RESEARCH anti-pattern). Pure: types only from the progress
// schema, so home and the tests can read it without Dexie. Ids the build does not know (an import, an
// older build) are ignored here and never rendered raw (T-07-50).
import { PLACEMENT_PART_IDS, type PlacementValue } from "../progress/schema.ts";
import { type Cell, type ConceptState, classifyConcept, misconception } from "./classify.ts";

export type PartId = keyof PlacementValue["parts"];
export type PartEntry = NonNullable<PlacementValue["parts"][PartId]>;
export type CellEntry = PlacementValue["latest"][string];
export type Override = PlacementValue["overrides"][string];
export type PartStatus = "not-started" | "in-progress" | "finished";

/** A fresh empty value each call, so no caller can change a shared one. */
export function emptyPlacement(): PlacementValue {
  return { version: 1, parts: {}, latest: {}, overrides: {} };
}

/** The status of a part as the intro words it. */
export function partStatus(part: PartEntry | undefined): PartStatus {
  return part?.status ?? "not-started";
}

/** True once the learner finished the part at least once, even while a retake is under way. */
export function finishedOnce(part: PartEntry | undefined): boolean {
  return part !== undefined && (part.status === "finished" || part.finishedAt !== undefined);
}

/** What the Track 0 page shows on the placement row: nothing, "In progress" or "Finished" (D-36). */
export type PlacementOverall = "none" | "in-progress" | "finished";

/**
 * The placement row's badge on the Track 0 page: "finished" once each of the four parts was finished
 * at least once, "in-progress" after any answer, otherwise "none". A part retaken later stays counted.
 */
export function placementOverall(value: PlacementValue): PlacementOverall {
  if (PLACEMENT_PART_IDS.every((id) => finishedOnce(value.parts[id]))) return "finished";
  const started = Object.keys(value.parts).length > 0 || Object.keys(value.latest).length > 0;
  return started ? "in-progress" : "none";
}

/**
 * The attempt a visit to the part belongs to: the one in progress, or the next one when the part is
 * finished (D-23: opening a finished part starts a new attempt at question 1).
 */
export function currentAttempt(part: PartEntry | undefined): number {
  if (!part) return 1;
  return part.status === "finished" ? part.attemptNo + 1 : part.attemptNo;
}

/** The part of a part's content the state reads: its id and the ids of its items in order. */
export interface PartItems {
  id: PartId;
  items: readonly { id: string }[];
}

function answeredIn(value: PlacementValue, itemId: string, attempt: number): boolean {
  const entry = Object.hasOwn(value.latest, itemId) ? value.latest[itemId] : undefined;
  return entry !== undefined && entry.attemptNo >= attempt;
}

/**
 * The index of the first question not answered in the current attempt, or `null` when every one is
 * (the part is done but not yet closed). Answers of an older attempt count as unanswered.
 */
export function nextUnanswered(value: PlacementValue, part: PartItems): number | null {
  const attempt = currentAttempt(value.parts[part.id]);
  const index = part.items.findIndex((item) => !answeredIn(value, item.id, attempt));
  return index === -1 ? null : index;
}

/** How many questions of the current attempt are answered. */
export function answeredCount(value: PlacementValue, part: PartItems): number {
  const attempt = currentAttempt(value.parts[part.id]);
  return part.items.filter((item) => answeredIn(value, item.id, attempt)).length;
}

/** The latest cells of the items of each concept, only for item ids the build knows. */
export function latestCells(
  value: PlacementValue,
  items: readonly { id: string; concept: string }[],
): Record<string, Cell[]> {
  const out: Record<string, Cell[]> = {};
  for (const item of items) {
    const entry = Object.hasOwn(value.latest, item.id) ? value.latest[item.id] : undefined;
    const list = out[item.concept] ?? [];
    if (entry) list.push(entry.cell);
    out[item.concept] = list;
  }
  return out;
}

export interface ConceptView {
  /** The state to show: the learner's override, else the derived one. */
  state: ConceptState;
  /** The state the answers alone give. */
  derived: ConceptState;
  /** The learner set it ("I know this" or "Teach me"). */
  overridden: boolean;
  /** Any answer was a sure mistake (the popover says so once, calmly). */
  misconception: boolean;
}

/** An override wins; without one the derived state shows. */
export function effectiveState(
  derived: ConceptState,
  override: Override | undefined,
): { state: ConceptState; overridden: boolean } {
  return override === undefined
    ? { state: derived, overridden: false }
    : { state: override, overridden: true };
}

/** The view of every concept the items name, derived from the stored cells and overrides. */
export function conceptStates(
  value: PlacementValue,
  items: readonly { id: string; concept: string }[],
): Record<string, ConceptView> {
  const out: Record<string, ConceptView> = {};
  for (const [concept, cells] of Object.entries(latestCells(value, items))) {
    const derived = classifyConcept(cells);
    const override = Object.hasOwn(value.overrides, concept) ? value.overrides[concept] : undefined;
    out[concept] = {
      ...effectiveState(derived, override),
      derived,
      misconception: misconception(cells),
    };
  }
  return out;
}

/**
 * `value` after one answer: the cell of the item, and its part in progress at the current attempt.
 * A finished part that is answered again opens attempt n + 1 and keeps its earlier `finishedAt`.
 */
export function applyAnswer(
  value: PlacementValue,
  answer: { partId: PartId; itemId: string; cell: Cell; choiceId?: string },
  at: string,
): PlacementValue {
  const part = value.parts[answer.partId];
  const attemptNo = currentAttempt(part);
  const entry: PartEntry = {
    status: "in-progress",
    attemptNo,
    startedAt: part?.startedAt ?? at,
    ...(part?.finishedAt === undefined ? {} : { finishedAt: part.finishedAt }),
  };
  const cell: CellEntry = {
    cell: answer.cell,
    ...(answer.choiceId === undefined ? {} : { choiceId: answer.choiceId }),
    answeredAt: at,
    attemptNo,
  };
  return {
    ...value,
    parts: { ...value.parts, [answer.partId]: entry },
    latest: { ...value.latest, [answer.itemId]: cell },
  };
}

/** `value` with the part closed. Closing a part that is already finished changes nothing. */
export function finishedValue(value: PlacementValue, partId: PartId, at: string): PlacementValue {
  const part = value.parts[partId];
  if (part?.status === "finished") return value;
  const entry: PartEntry = {
    status: "finished",
    attemptNo: currentAttempt(part),
    startedAt: part?.startedAt ?? at,
    finishedAt: at,
  };
  return { ...value, parts: { ...value.parts, [partId]: entry } };
}

/** `value` with the concept set by the learner. Only ids of the closed enum are written (T-07-18). */
export function withOverride(
  value: PlacementValue,
  concept: string,
  override: Override,
): PlacementValue {
  return { ...value, overrides: { ...value.overrides, [concept]: override } };
}

/** `value` with the concept's override removed, so the answers decide again. */
export function withoutOverride(value: PlacementValue, concept: string): PlacementValue {
  const overrides = { ...value.overrides };
  delete overrides[concept];
  return { ...value, overrides };
}

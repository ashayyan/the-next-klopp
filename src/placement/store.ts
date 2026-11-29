// Placement storage (D-22, D-24): one attempt row of kind `placement` and the one `placement`
// settings row, written together in one Dexie transaction with the study day. The shape was added
// by 07-03 (no new table, DB_VERSION stays 1). This module never calls recordAnswer and never writes
// the `cards` table: a placement answer makes no review card (D-22). Reads never throw; a settings
// row that fails its schema is rebuilt from the attempts log and written back (UI-SPEC E7 error).
import { now } from "../progress/clock.ts";
import {
  type AttemptRow,
  PLACEMENT_PART_IDS,
  type PlacementValue,
  placementValueSchema,
  settingRowSchema,
} from "../progress/schema.ts";
import { getProgressStore, type ProgressStore } from "../progress/store.ts";
import { recordStudyUnit, wholeMs } from "../progress/studyDays.ts";
import { type Cell, cellOf } from "./classify.ts";
import { type PfsaSelection, SKIPPED_ANSWER, toAnswer } from "./pfsa.ts";
import {
  applyAnswer,
  emptyPlacement,
  finishedValue,
  type Override,
  type PartId,
  withOverride,
  withoutOverride,
} from "./state.ts";

/** One answered question, as the page reports it. */
export interface PlacementAnswer {
  partId: PartId;
  itemId: string;
  concept: string;
  /** The option chosen; absent for "Not sure yet" and for a pitch item. */
  choiceId?: string;
  correct: boolean;
  /** `null` for "Not sure yet". */
  confidence: "sure" | "guess" | null;
  notSureYet: boolean;
  /** Time to answer in milliseconds; stored as a whole number and never shown (D-21). */
  ms: number;
}

/** Questions of a part, for rebuilding a row from the log. */
const REBUILD_PART_SIZE = 6;

/** The attempt row of one answer. "Not sure yet" is never correct and has no confidence. */
export function attemptOf(answer: PlacementAnswer, at: string): AttemptRow {
  const notSureYet = answer.notSureYet;
  return {
    kind: "placement",
    itemId: answer.itemId,
    chunkId: answer.partId,
    concept: answer.concept,
    skills: [answer.concept],
    correct: !notSureYet && answer.correct,
    confidence: notSureYet ? null : answer.confidence,
    notSureYet,
    ms: wholeMs(answer.ms),
    at,
    ...(answer.choiceId === undefined || notSureYet ? {} : { choiceId: answer.choiceId }),
  };
}

/** The cell of an answer: the one rule of classify.ts. */
export function cellOfAnswer(answer: PlacementAnswer): Cell {
  return cellOf({
    notSureYet: answer.notSureYet,
    correct: answer.correct,
    confidence: answer.confidence,
  });
}

/**
 * A placement value rebuilt from the attempts log: the latest cell of each item (by time, the later
 * row on a tie), the attempt number of an item as the number of its rows, and each part's status from
 * how many of its items the newest attempt answered. Overrides and the PFSA answer live only in the
 * row, so they are lost with it; the answers are not.
 */
export function rebuildPlacement(attempts: readonly AttemptRow[]): PlacementValue {
  const rows = attempts.flatMap((row, order) => (row.kind === "placement" ? [{ row, order }] : []));
  const byItem = new Map<string, typeof rows>();
  for (const entry of rows) {
    const list = byItem.get(entry.row.itemId) ?? [];
    list.push(entry);
    byItem.set(entry.row.itemId, list);
  }
  const value = emptyPlacement();
  const partOf = new Map<string, PartId>();
  for (const [itemId, list] of byItem) {
    list.sort((a, b) => a.row.at.localeCompare(b.row.at) || a.order - b.order);
    const last = list[list.length - 1];
    if (!last) continue;
    partOf.set(itemId, last.row.chunkId);
    value.latest[itemId] = {
      cell: cellOf(last.row),
      ...(last.row.choiceId === undefined ? {} : { choiceId: last.row.choiceId }),
      answeredAt: last.row.at,
      attemptNo: list.length,
    };
  }
  for (const partId of PLACEMENT_PART_IDS) {
    const items = [...partOf].filter(([, part]) => part === partId).map(([id]) => id);
    if (items.length === 0) continue;
    const attemptNo = Math.max(...items.map((id) => value.latest[id]?.attemptNo ?? 1));
    const answered = items.filter((id) => value.latest[id]?.attemptNo === attemptNo).length;
    const times = items.map((id) => value.latest[id]?.answeredAt ?? "").sort();
    const first = times[0];
    const lastAt = times[times.length - 1];
    if (first === undefined || lastAt === undefined) continue;
    const complete = answered >= REBUILD_PART_SIZE;
    value.parts[partId] = {
      status: complete ? "finished" : "in-progress",
      attemptNo,
      startedAt: first,
      ...(complete ? { finishedAt: lastAt } : {}),
    };
  }
  return value;
}

/** The stored value parsed, or null when the row is missing or fails its schema. */
function parsedValue(row: unknown): PlacementValue | null {
  const parsed = settingRowSchema.safeParse(row);
  if (!parsed.success || parsed.data.key !== "placement") return null;
  const value = placementValueSchema.safeParse(parsed.data.value);
  return value.success ? value.data : null;
}

/** The value of the row inside an open transaction, rebuilt from the log when the row is unreadable. */
async function valueIn(tx: ProgressStore): Promise<PlacementValue> {
  const stored = parsedValue(await tx.settings.get("placement"));
  if (stored) return stored;
  return rebuildPlacement(await tx.attempts.toArray());
}

/** Validate then write the row. Resolves false when the value is refused or the write fails. */
export async function writePlacement(
  value: PlacementValue,
  store?: ProgressStore,
): Promise<boolean> {
  const parsed = settingRowSchema.safeParse({ key: "placement", value });
  if (!parsed.success) return false;
  try {
    const target = store ?? (await getProgressStore());
    await target.settings.put(parsed.data);
    return true;
  } catch {
    return false;
  }
}

/**
 * The placement value. A missing row with no placement answers is the empty value; a row that fails
 * its schema, or a missing row with answers in the log, is rebuilt from the log and written back.
 * Never throws: a store that cannot be read is the empty value.
 */
export async function readPlacement(store?: ProgressStore): Promise<PlacementValue> {
  try {
    const target = store ?? (await getProgressStore());
    const stored = parsedValue(await target.settings.get("placement"));
    if (stored) return stored;
    const rebuilt = rebuildPlacement(await target.attempts.toArray());
    if (Object.keys(rebuilt.latest).length > 0) await writePlacement(rebuilt, target);
    return rebuilt;
  } catch {
    return emptyPlacement();
  }
}

/**
 * Store one answer: the attempt, the placement row and the study day, in one transaction, so either
 * all of it is written or none. Resolves `{ ok: false }` when the store or the row schema refuses;
 * never throws. No card is made (D-22).
 */
export async function recordPlacementAnswer(
  answer: PlacementAnswer,
  store?: ProgressStore,
): Promise<{ ok: boolean }> {
  try {
    const target = store ?? (await getProgressStore());
    const at = now().toISOString();
    await target.transaction(async (tx) => {
      const current = await valueIn(tx);
      const next = applyAnswer(
        current,
        {
          partId: answer.partId,
          itemId: answer.itemId,
          cell: cellOfAnswer(answer),
          ...(answer.choiceId === undefined || answer.notSureYet
            ? {}
            : { choiceId: answer.choiceId }),
        },
        at,
      );
      const row = settingRowSchema.safeParse({ key: "placement", value: next });
      if (!row.success) throw new Error("the placement row was refused");
      await tx.attempts.add(attemptOf(answer, at));
      await tx.settings.put(row.data);
      await recordStudyUnit("placement", answer.ms, tx);
    });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

/** Close a part ("Finish this part"). Resolves `{ ok: false }` on a refusal; closing twice changes nothing. */
export async function finishPlacementPart(
  partId: PartId,
  store?: ProgressStore,
): Promise<{ ok: boolean }> {
  try {
    const target = store ?? (await getProgressStore());
    const at = now().toISOString();
    await target.transaction(async (tx) => {
      const next = finishedValue(await valueIn(tx), partId, at);
      const row = settingRowSchema.safeParse({ key: "placement", value: next });
      if (!row.success) throw new Error("the placement row was refused");
      await tx.settings.put(row.data);
    });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

/** Run one read-modify-write of the placement row in a transaction. Resolves false on a refusal; never throws. */
async function changeValue(
  change: (value: PlacementValue) => PlacementValue,
  store?: ProgressStore,
): Promise<{ ok: boolean }> {
  try {
    const target = store ?? (await getProgressStore());
    await target.transaction(async (tx) => {
      const next = change(await valueIn(tx));
      const row = settingRowSchema.safeParse({ key: "placement", value: next });
      if (!row.success) throw new Error("the placement row was refused");
      await tx.settings.put(row.data);
    });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

/** "I know this" or "Teach me": the learner sets a concept to known or new (D-21). */
export function setOverride(
  concept: string,
  override: Override,
  store?: ProgressStore,
): Promise<{ ok: boolean }> {
  return changeValue((value) => withOverride(value, concept, override), store);
}

/** "Use my answers instead": the derived state shows again. Clearing a concept with no override changes nothing. */
export function clearOverride(concept: string, store?: ProgressStore): Promise<{ ok: boolean }> {
  return changeValue((value) => withoutOverride(value, concept), store);
}

/** The result of saving the PFSA answer: stored, refused for an empty selection, or the write failed. */
export type SavePfsaResult = { ok: true } | { ok: false; reason: "empty" | "write" };

/**
 * Store the PFSA answer (D-26) in `placement.pfsa`, its one home. A selection with nothing ticked is
 * refused (`reason: "empty"`) and nothing is written; a refused write keeps the old row. Never throws.
 */
export async function savePfsa(
  selection: PfsaSelection,
  store?: ProgressStore,
): Promise<SavePfsaResult> {
  const answer = toAnswer(selection);
  if (answer === null) return { ok: false, reason: "empty" };
  const { ok } = await changeValue((value) => ({ ...value, pfsa: answer }), store);
  return ok ? { ok: true } : { ok: false, reason: "write" };
}

/** "Skip this question": stored as asked and skipped, so the card never shows again. Never throws. */
export function skipPfsa(store?: ProgressStore): Promise<{ ok: boolean }> {
  return changeValue((value) => ({ ...value, pfsa: SKIPPED_ANSWER }), store);
}

// Saving one Watch Gym answer (08-08, D-33, UI-SPEC item 9): the attempts row of kind `watch-gym`
// built by toAttemptRow and one `watch-gym` study unit, in one Dexie transaction, so either both are
// written or neither. The unit is `watch-gym`, or `short-session` when the clip is a low-energy
// session (08-31, 08-RESEARCH Pattern 12), which sets studyDays.lowEnergy. No review card and no review log is ever written: a clip never joins the
// review queue. The row is parsed with the progress schema before the write (T-08-19). Never throws:
// any refusal (an invalid row, a store that cannot open, a failed write) resolves false, and the
// player keeps the answer on screen and shows its save error line.
import { now as clockNow } from "../progress/clock.ts";
import { attemptRowSchema } from "../progress/schema.ts";
import { getProgressStore, type ProgressStore } from "../progress/store.ts";
import { recordStudyUnit, type UnitKind } from "../progress/studyDays.ts";
import type { MissionQuestion } from "../schemas/watchGym.ts";
import { type AnswerOutcome, toAttemptRow } from "./attempt.ts";
import type { MissionEntry } from "./missions.ts";

/** The UI-SPEC save error line (danger inline). */
export const SAVE_FAILED =
  "This answer couldn’t be saved. Your answer is still on screen; reload the page and try again.";

export interface RecordMeta {
  /** Milliseconds from the question on screen to the answer. */
  ms: number;
  /** The instant of the answer; the app clock by default. */
  at?: Date;
  /**
   * Which study unit the answer counts: `short-session` for a clip in a low-energy session (the
   * `/session` page, or a clip opened with `?low=1`), else `watch-gym` (the default).
   */
  unit?: Extract<UnitKind, "watch-gym" | "short-session">;
}

/** The unit kind of a clip: a low-energy session counts `short-session`, any other clip `watch-gym`. */
export function unitForClip(lowEnergy: boolean): "watch-gym" | "short-session" {
  return lowEnergy ? "short-session" : "watch-gym";
}

/**
 * Store one answered (or shown) question of a mission. Resolves true when the attempt and the study
 * unit are stored, false otherwise. `store` is for tests; the app uses the page store.
 */
export async function recordWatchGymAttempt(
  mission: Pick<MissionEntry, "id" | "concepts">,
  question: Pick<MissionQuestion, "id" | "answer">,
  outcome: AnswerOutcome,
  meta: RecordMeta,
  store?: ProgressStore,
): Promise<boolean> {
  try {
    const at = meta.at ?? clockNow();
    const row = toAttemptRow(mission, question, outcome, { at: at.toISOString(), ms: meta.ms });
    const parsed = attemptRowSchema.safeParse(row);
    if (!parsed.success) return false;
    const target = store ?? (await getProgressStore());
    await target.transaction(async (tx) => {
      await tx.attempts.add(parsed.data);
      await recordStudyUnit(meta.unit ?? "watch-gym", meta.ms, tx);
    });
    return true;
  } catch {
    return false;
  }
}

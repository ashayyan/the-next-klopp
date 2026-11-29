// Where the learner left each lesson (LRN-04, D-09: every screen is a checkpoint). Reads never
// throw and writes are fire and forget: a failed store means the lesson still runs, with no toast
// and no "Saved" flash (UI-SPEC "Resume").
import { now } from "./clock.ts";
import type { LessonProgressRow } from "./schema.ts";
import { getProgressStore } from "./store.ts";

export type { LessonProgressRow };

export interface SaveLessonProgressInput {
  lessonId: string;
  lessonVersion: number;
  stepId: string;
  stage: LessonProgressRow["stage"];
  doneStepIds: readonly string[];
  finishedAt?: string;
}

/** The saved row for a lesson, or null when none exists or storage failed. Never throws. */
export async function getSavedLesson(lessonId: string): Promise<LessonProgressRow | null> {
  try {
    const store = await getProgressStore();
    return (await store.lessonProgress.get(lessonId)) ?? null;
  } catch {
    return null;
  }
}

/** Write the checkpoint, keeping the first `startedAt`. Errors are caught and dropped. */
export function saveLessonProgress(input: SaveLessonProgressInput): void {
  void (async () => {
    try {
      const store = await getProgressStore();
      // One transaction, so a checkpoint that started earlier cannot overwrite `finishedAt` with a
      // row read before it was written.
      await store.transaction(async (tx) => {
        const existing = await tx.lessonProgress.get(input.lessonId);
        const at = now().toISOString();
        const row: LessonProgressRow = {
          lessonId: input.lessonId,
          lessonVersion: input.lessonVersion,
          stepId: input.stepId,
          stage: input.stage,
          doneStepIds: [...input.doneStepIds],
          startedAt: existing?.startedAt ?? at,
          updatedAt: at,
        };
        const finishedAt = input.finishedAt ?? existing?.finishedAt;
        if (finishedAt !== undefined) row.finishedAt = finishedAt;
        await tx.lessonProgress.put(row);
      });
    } catch {
      // No toast and no flash: the lesson goes on.
    }
  })();
}

/** The ids of the lessons the learner has finished (a row with `finishedAt`). Never throws. */
export async function finishedLessonIds(): Promise<Set<string>> {
  try {
    const store = await getProgressStore();
    const rows = await store.lessonProgress.toArray();
    return new Set(rows.filter((row) => row.finishedAt !== undefined).map((row) => row.lessonId));
  } catch {
    return new Set();
  }
}

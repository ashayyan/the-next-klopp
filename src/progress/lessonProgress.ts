// Where the learner left each lesson (LRN-04, D-09: every screen is a checkpoint). Reads never
// throw and writes are fire and forget: a failed store means the lesson still runs, with no toast
// and no "Saved" flash (UI-SPEC "Resume").
import { now } from "./clock.ts";
import { getProgressStore } from "./store.ts";

export interface LessonProgressRow {
  lessonId: string;
  lessonVersion: number;
  stepId: string;
  /** The Lesson Loop stage of `stepId`, for the changed-lesson fallback (D-10). */
  stage: string;
  doneStepIds: string[];
  /** ISO instants from `clock.now()`. */
  startedAt: string;
  updatedAt: string;
  finishedAt?: string;
}

export interface SaveLessonProgressInput {
  lessonId: string;
  lessonVersion: number;
  stepId: string;
  stage: string;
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
      const existing = await store.lessonProgress.get(input.lessonId);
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
      await store.lessonProgress.put(row);
    } catch {
      // No toast and no flash: the lesson goes on.
    }
  })();
}

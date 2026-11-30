// The learner's own words on a chapter wrap-up (08-22, D-21, D-22): two notes per chapter, kept in the
// `notes` table with `lessonId: "wrap:<chapterId>"` and `stepId: "explain"` or `"scout"`. The export
// schema leaves a note's `lessonId` and `stepId` unpatterned (08-PATTERNS A2, checked in 08-22), so the
// colon form is valid and travels in the learner's export. A save upserts by (lessonId, stepId): one row
// per part, kept for good, never scored. Nothing here throws: a refused write returns false and the
// page shows its own danger line and keeps the text on screen (UI-SPEC E3 error).
import { now } from "../../progress/clock.ts";
import { type NoteRow, noteRowSchema } from "../../progress/schema.ts";
import { getProgressStore, type ProgressStore } from "../../progress/store.ts";

/** The two written parts of a wrap-up. */
export type WrapStep = "explain" | "scout";

/** The longest text each part keeps (UI-SPEC E3 long-text); the field stops there too. */
export const WRAP_MAX: Readonly<Record<WrapStep, number>> = { explain: 400, scout: 300 };

/** What a learner has written, empty for a part not written yet. */
export type WrapNotes = Record<WrapStep, string>;

/** The `lessonId` of a chapter's notes. */
export function wrapLessonId(chapterId: string): string {
  return `wrap:${chapterId}`;
}

const empty = (): WrapNotes => ({ explain: "", scout: "" });

/** The saved text of a chapter's wrap-up; empty for a part with none, and for an unreadable store. */
export async function readWrapNotes(chapterId: string, store?: ProgressStore): Promise<WrapNotes> {
  const notes = empty();
  try {
    const target = store ?? (await getProgressStore());
    const lessonId = wrapLessonId(chapterId);
    for (const row of await target.notes.toArray()) {
      if (row.lessonId !== lessonId) continue;
      if (row.stepId === "explain" || row.stepId === "scout") notes[row.stepId] = row.text;
    }
  } catch {
    // An unreadable store is an empty wrap-up, never an error on the page.
  }
  return notes;
}

/**
 * Store one part of a chapter's wrap-up, replacing the text of that part and keeping its first
 * instant. The text is cut to the part's limit first. Resolves true when stored, false when the row is
 * refused or the write fails. Empty text for a part never saved writes nothing.
 */
export async function saveWrapNote(
  chapterId: string,
  step: WrapStep,
  text: string,
  store?: ProgressStore,
): Promise<boolean> {
  try {
    const target = store ?? (await getProgressStore());
    const lessonId = wrapLessonId(chapterId);
    const kept = text.slice(0, WRAP_MAX[step]);
    return await target.transaction(async (tx) => {
      const existing = (await tx.notes.toArray()).find(
        (row) => row.lessonId === lessonId && row.stepId === step,
      );
      if (existing === undefined && kept === "") return true;
      const row: NoteRow = {
        ...(existing?.id === undefined ? {} : { id: existing.id }),
        lessonId,
        stepId: step,
        createdAt: existing?.createdAt ?? now().toISOString(),
        text: kept,
      };
      const parsed = noteRowSchema.safeParse(row);
      if (!parsed.success) return false;
      await tx.notes.put(parsed.data);
      return true;
    });
  } catch {
    return false;
  }
}

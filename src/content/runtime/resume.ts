// Which screen a lesson opens on (LRN-04, D-10). Pure, so the order is testable without a browser:
// an explicit `?step=` the lesson has, then the saved screen, then the first screen of the saved
// screen's stage when the lesson changed under it, then screen 1. A saved id or stage the current
// spec does not have is never trusted (T-06-08). Plain data and type-only imports, no React.
import type { LessonStage } from "../../schemas/lesson.ts";
import { RAIL_LABEL, railStepFor } from "./stages.ts";

/** The part of a saved row the resolver reads. */
export interface SavedPosition {
  stepId: string;
  stage?: LessonStage;
  /** Set once the learner has finished the lesson: it then opens at the start with no note. */
  finishedAt?: string | undefined;
}

/**
 * resumed: the saved screen opened; changed-stage: the lesson no longer has the saved screen, so it
 * opens at the first screen of the same stage; changed: the stage is gone too, so screen 1.
 */
export type ResumeNoteKind = "resumed" | "changed-stage" | "changed";

export interface ResolvedSaved {
  /** 0-based screen to open. */
  index: number;
  /** The status line to show on the first screen of the visit, or null for none. */
  note: ResumeNoteKind | null;
  /** The rail label of the saved stage, for the `changed-stage` note. */
  railLabel?: string;
}

export function resolveSaved(
  steps: readonly { id: string; stage: LessonStage }[],
  requested: string | null,
  saved: SavedPosition | null | undefined,
): ResolvedSaved {
  const find = (id: string) => steps.findIndex((s) => s.id === id);
  if (requested !== null) {
    return { index: Math.max(find(requested), 0), note: null };
  }
  if (!saved || saved.finishedAt !== undefined) return { index: 0, note: null };

  const at = find(saved.stepId);
  // Opening on screen 1 needs no "picked up" cue: the learner was already there.
  if (at >= 0) return { index: at, note: at === 0 ? null : "resumed" };

  if (saved.stage !== undefined) {
    const sameStage = steps.findIndex((s) => s.stage === saved.stage);
    if (sameStage >= 0) {
      return {
        index: sameStage,
        note: "changed-stage",
        railLabel: RAIL_LABEL[railStepFor(saved.stage)],
      };
    }
  }
  return { index: 0, note: "changed" };
}

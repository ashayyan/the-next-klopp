// Lesson Loop wording shared by the lesson frame and the walker (tests/walker/walker.spec.ts
// imports this file under Node, so it holds plain data and type-only imports, no React).
// 05-UI-SPEC "Lesson runtime": the eight spec stages map onto the seven rail positions, and the
// step CTA copy is decided per screen from the stage of the next one.
import type { LessonStage } from "../../schemas/lesson.ts";
import type { LessonStepId } from "../../ui/lesson/StepRail.tsx";

/** Rail labels, the same strings as LESSON_LOOP_STEPS (a test keeps the two equal). */
export const RAIL_LABEL: Readonly<Record<LessonStepId, string>> = {
  hook: "Hook",
  "see-it": "See it",
  "touch-it": "Touch it",
  predict: "Predict",
  "do-it": "Do it",
  "lock-it-in": "Lock it in",
  "connect-it": "Connect it",
};

const RAIL_FOR_STAGE: Readonly<Record<LessonStage, LessonStepId>> = {
  hook: "hook",
  see: "see-it",
  touch: "touch-it",
  // "Predict then reveal" is one Lesson Loop step, so both screens sit at rail position 4.
  predict: "predict",
  reveal: "predict",
  do: "do-it",
  "lock-in": "lock-it-in",
  connect: "connect-it",
};

/** The rail position a spec stage shows as current. */
export function railStepFor(stage: LessonStage): LessonStepId {
  return RAIL_FOR_STAGE[stage];
}

/**
 * The primary CTA of screen `index` (0-based): "Finish lesson" on the last screen, "See the answer"
 * on a predict screen followed by its reveal, "Continue" when the next screen has the same stage,
 * otherwise "Continue to {rail label}" of the next screen.
 */
export function ctaLabel(steps: readonly { stage: LessonStage }[], index: number): string {
  const current = steps[index];
  const next = steps[index + 1];
  if (!current || !next) return "Finish lesson";
  if (current.stage === "predict" && next.stage === "reveal") return "See the answer";
  if (current.stage === next.stage) return "Continue";
  return `Continue to ${RAIL_LABEL[railStepFor(next.stage)]}`;
}

/**
 * The index of the screen whose button finishes the lesson: the last one, or with `?skip=quick`
 * (exact word, D-22) the last lock-in screen. The lock-in answers still record and make their cards.
 */
export function finishIndex(steps: readonly { stage: LessonStage }[], skipQuick: boolean): number {
  const lockIn = skipQuick ? steps.findLastIndex((step) => step.stage === "lock-in") : -1;
  return lockIn === -1 ? steps.length - 1 : lockIn;
}

/**
 * True on the finish screen and on any screen after it. With `?skip=quick` a learner can stand past the
 * last lock-in screen (a typed `?step=`); that screen must finish the lesson, never wait for a next
 * screen that the skip left out (WR-A-01).
 */
export function isFinishScreen(
  steps: readonly { stage: LessonStage }[],
  index: number,
  skipQuick: boolean,
): boolean {
  return index >= finishIndex(steps, skipQuick);
}

/** The polite announcement after a screen change; `index` is 0-based. */
export function screenAnnouncement(
  stage: LessonStage,
  index: number,
  total: number,
  heading: string,
): string {
  return `${RAIL_LABEL[railStepFor(stage)]}, screen ${index + 1} of ${total}: ${heading.trim()}`;
}

/** "Screen {i} of {n}", `index` 0-based. */
export function screenCount(index: number, total: number): string {
  return `Screen ${index + 1} of ${total}`;
}

// The lesson frame's runtime contract for the components inside a lesson: MDX `<Step>` and
// `<Visual>`, and the registered interactions (05-11, 05-12). Plain context, no React component.
import { createContext, useContext } from "react";
import type { LessonMeta } from "../lessonMeta.ts";
import type { LessonEntry, LessonStepSpec } from "../lessons.ts";

export interface LessonFrameValue {
  lesson: LessonEntry;
  /**
   * The lesson's meta chunk (08-01, ADR 0026), `null` until it has loaded: what an interaction reads
   * about the lesson's words (the stage cards' linked headings) without the shell carrying them.
   */
  meta?: LessonMeta | null;
  /** 0-based index of the screen on show. */
  stepIndex: number;
  step: LessonStepSpec;
  /** The visual region element; `<Visual>` portals into it. `null` until it has mounted. */
  visualTarget: HTMLElement | null;
  /** The legend region element; a `<Visual scene>` portals its Notation legend into it. */
  legendTarget: HTMLElement | null;
  /** `?fallback=1`: every interaction opens in its text version. */
  fallback: boolean;
  /** The Captions setting (D-43), read before the first render: off removes the caption lines. */
  captions: boolean;
  /** An interaction calls this once its task is done, so the step CTA appears. */
  markStepDone: (stepId: string) => void;
  isStepDone: (stepId: string) => boolean;
  /**
   * Memory for this lesson visit only (a predict step's guess, the Text version switch). It lives as
   * long as the frame; nothing is stored or sent.
   */
  visit: Map<string, unknown>;
  /** Id of the current step heading `h2` (the interaction slot's `aria-labelledby`). */
  headingId: string;
  /** Classes for the `<section data-lesson-step>` region (layout.ts). */
  stepClassName: string;
  /** Classes for the heading and the body inside the step region (CSS order below 1280 px). */
  headingClassName: string;
  bodyClassName: string;
  /** The step heading calls this when it mounts; the frame focuses it after a screen change. */
  onHeadingMount: (el: HTMLElement) => void;
  /** `<Visual>` registers while mounted, so the frame knows the screen is not text-only. */
  registerVisual: () => () => void;
}

export const LessonFrameContext = createContext<LessonFrameValue | null>(null);

/** The frame around the current lesson, or `null` outside one (MDX rendered on its own). */
export function useLessonFrame(): LessonFrameValue | null {
  return useContext(LessonFrameContext);
}

/** The id of the step heading for a step id; stable, so `aria-labelledby` can point at it. */
export function stepHeadingId(stepId: string): string {
  return `step-heading-${stepId}`;
}

/** Key of a `tap-pitch` answer in the lesson-visit memory, so the reveal screen can draw it. */
export const tapVisitKey = (itemId: string): string => `tap:${itemId}`;

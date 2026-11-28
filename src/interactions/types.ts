// What every registered interaction component receives from the interaction slot. Type-only module,
// so components and the registry share it without importing each other.
import type { LessonStep, QuizItem } from "../schemas/lesson.ts";

export interface InteractionComponentProps<P> {
  /** The step's `interaction.props`, already checked against the registry schema. */
  props: P;
  stepId: string;
  /** The lesson's `quiz[]`. */
  quiz: readonly QuizItem[];
  /** The lesson's steps, so a step can read the settings of another (a reveal reads its predict). */
  steps: readonly LessonStep[];
  /** Call once the task is done: the step CTA appears (frame.markStepDone). */
  onDone: () => void;
  /** Id of the step heading `h2`, which names the slot. */
  headingId: string;
  /**
   * Memory for this lesson visit only (frame.visit): nothing is stored or sent. A predict step
   * writes its guess under its step id and the reveal step reads it.
   */
  visit: Map<string, unknown>;
}

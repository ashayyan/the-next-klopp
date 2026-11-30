// What every registered interaction component receives from the interaction slot. Type-only module,
// so components and the registry share it without importing each other.
import type { LessonStep, QuizItem } from "../schemas/lesson.ts";

/**
 * What an answering interaction reports once, on its first real check (D-41). The lesson frame adds
 * the lesson, the step and the stage, and stores it; nothing in a report is shown back to the learner.
 */
export interface AnswerReport {
  /** The quiz item answered; absent for a prediction. */
  itemId?: string;
  correct: boolean;
  /** The option chosen (a quiz or a prediction). */
  choiceId?: string;
  predictionText?: string;
  /** Metres from the answer: a tap, or the largest gap of a shape. */
  errorM?: number;
  /** One gap in metres per player, in the item's player order. */
  errorsM?: number[];
  tap?: { x: number; y: number };
  positions?: { id: string; x: number; y: number }[];
  /** "Show the answer" was pressed in review mode: graded Again whatever `correct` says (D-26). */
  shown?: boolean;
  /** Time to answer in milliseconds, from the first render of the step to the check (a duration). */
  ms: number;
}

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
  /**
   * Where the component runs. "lesson" (the default) is a lesson step: the step CTA follows `onDone`.
   * "review" is a review card (06-12): the page owns the question `h2` (named by `headingId`) and "Next card",
   * the component adds the quiet "Show the answer" and never calls `onDone` for a CTA. "placement" is a
   * Start Here question (07-05): the page owns the question, the confidence row, the feedback and "Next question".
   */
  mode?: "lesson" | "review" | "placement";
  /** Call once on the first real check with what the learner answered (the frame stores it). */
  onAnswer?: (report: AnswerReport) => void;
}

// Where the learner is, for the "I'm confused here" note (06-04, D-22, 06-RESEARCH Pattern 8). The
// button lives in the top bar, outside the lesson and the scene, so it cannot read them: the lesson
// frame, the app bar and the scene clock register what they know here and the save reads it once.
// A vanilla store with one singleton: the page has one location at a time.
import { createStore } from "zustand/vanilla";
import type { FeedbackRow } from "./schema.ts";

type LoopStage = NonNullable<FeedbackRow["stage"]>;

export interface FeedbackContext {
  /** The path of the screen, without the query. */
  route: string;
  lessonId?: string | undefined;
  lessonVersion?: number | undefined;
  stepId?: string | undefined;
  stage?: LoopStage | undefined;
  interactionId?: string | undefined;
  /** Focus mode as the lesson frame shows it; shell pages leave it unset and the setting is read. */
  focus?: boolean | undefined;
  /** The playing scene's clock in seconds, registered by `scene-playback` while it is mounted. */
  getSceneT: (() => number) | null;
}

const EMPTY: FeedbackContext = { route: "", getSceneT: null };

const store = createStore<FeedbackContext>(() => ({ ...EMPTY }));

export function getFeedbackContext(): FeedbackContext {
  return store.getState();
}

/** Merge what the caller knows; fields passed as `undefined` are cleared. */
export function setFeedbackContext(partial: Partial<FeedbackContext>): void {
  store.setState(partial);
}

/** Leaving a lesson: the lesson, screen and scene fields go, the route stays. */
export function clearLessonContext(): void {
  store.setState({
    lessonId: undefined,
    lessonVersion: undefined,
    stepId: undefined,
    stage: undefined,
    interactionId: undefined,
    focus: undefined,
    getSceneT: null,
  });
}

/** Test helper: back to a blank location. */
export function resetFeedbackContext(): void {
  store.setState({ ...EMPTY }, true);
}

// The context scene of a `tap-pitch` item (D-45, ADR 0012 rule 3): the pitch is paused at the event
// before the decision, taken from the scene's own events (`atEvent`), never from a fixed time split.
// Pure: the scene is cut so that the decision event and everything after it stay hidden, otherwise
// the pass line the learner is asked to predict would already be drawn.
import type { Scene } from "../../scene/schema.ts";

export interface ContextFrame {
  /** The scene with only the events before the decision. */
  scene: Scene;
  /** Scene time to draw it at, in seconds. */
  t: number;
}

/**
 * The scene paused at `events[atEvent].t` with `events[atEvent]` and later events hidden. Without
 * `atEvent` it is the first frame with no events. An `atEvent` past the last event holds the last
 * frame with every event shown, so a mistaken index never throws and never hides the question.
 */
export function contextFrame(scene: Scene, atEvent: number | undefined): ContextFrame {
  const first = scene.frames[0]?.t ?? 0;
  if (atEvent === undefined) return { scene: { ...scene, events: [] }, t: first };
  const last = scene.frames[scene.frames.length - 1]?.t ?? first;
  const decision = scene.events[atEvent];
  if (!decision) return { scene, t: last };
  return { scene: { ...scene, events: scene.events.slice(0, atEvent) }, t: decision.t };
}

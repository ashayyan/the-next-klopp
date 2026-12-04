// Captions for moving visuals (06-UI-SPEC "Captions (D-43, D-45)", ADR 0012 rules 1 to 3): one line
// that says which phase of play the scene is in and what the latest event is. Everything here is
// pure and a function of one value, the scene time `t`: the event index at `t` (an integer, so a
// component that selects it re-renders only when an event passes, never per frame), then the phase
// that index falls in. Phase boundaries come from the scene's own events (`fromEvent`), never from a
// fixed time split. Erasable TypeScript only: the content validator imports this file under Node.
import type { ScenePhase } from "../../schemas/lesson.ts";
import type { Scene, SceneEvent } from "../schema.ts";

/** What the caption says before any event has happened. */
export const BEFORE_FIRST_ACTION = "Before the first action: press Play or step forward.";
/** Longest caption, in words (06-UI-SPEC). */
export const CAPTION_MAX_WORDS = 20;
/** Two times closer than this are the same time (float noise from summing small ticks). */
const EPSILON = 1e-9;

function nameOf(scene: Scene, id: string | undefined): string {
  if (id === undefined) return "";
  const entity = scene.entities.find((e) => e.id === id);
  return entity?.name ?? entity?.label ?? id;
}

/** "Mangala passes to Danilo": who did what, in words. The text version lists the same words. */
export function describeEvent(scene: Scene, event: SceneEvent): string {
  const team = scene.teams.find((t) => t.id === event.team)?.name ?? event.team;
  const who = event.player !== undefined ? nameOf(scene, event.player) : team;
  switch (event.type) {
    case "pass":
      return event.receiver !== undefined
        ? `${who} passes to ${nameOf(scene, event.receiver)}`
        : `${who} passes`;
    case "carry":
      return `${who} carries the ball`;
    case "run":
      return `${who} makes a run`;
    case "shot":
      return event.goal ? `${who} shoots and scores` : `${who} shoots`;
    case "pressure":
      return event.target !== undefined
        ? `${who} presses ${nameOf(scene, event.target)}`
        : `${who} presses`;
  }
}

/** The events in the order they happen (the sort is stable for equal times). */
export function eventsInOrder(scene: Scene): SceneEvent[] {
  return [...scene.events].sort((a, b) => a.t - b.t);
}

/**
 * The events that happen inside the played part `[from, to]` (both ends count), in order. Without a
 * window every event counts. A windowed clip's words (its text version, its text alternative) must
 * not name what happens before or after the part the learner sees.
 */
export function eventsInWindow(
  scene: Scene,
  window?: readonly [number, number] | null,
): SceneEvent[] {
  const events = eventsInOrder(scene);
  if (!window) return events;
  const [from, to] = window;
  return events.filter((event) => event.t >= from - EPSILON && event.t <= to + EPSILON);
}

/** The scene with only its in-window events, for describing what a windowed clip shows. */
export function sceneInWindow(scene: Scene, window?: readonly [number, number] | null): Scene {
  return window ? { ...scene, events: eventsInWindow(scene, window) } : scene;
}

/**
 * The index (in event order) of the latest event at or before `t`; -1 before the first. It is an
 * integer on purpose: a component selecting it re-renders only at an event boundary.
 */
export function eventIndexAt(scene: Scene, t: number): number {
  let index = -1;
  eventsInOrder(scene).forEach((event, i) => {
    if (event.t <= t + EPSILON) index = i;
  });
  return index;
}

/** The phase `index` falls in: the last one whose `fromEvent` is at most `index`. */
export function phaseAt(
  phases: readonly ScenePhase[] | undefined,
  index: number,
): ScenePhase | undefined {
  let found: ScenePhase | undefined;
  for (const phase of phases ?? []) {
    if (phase.fromEvent <= index) found = phase;
  }
  return found;
}

/** The caption of the event at `index` (event order), or the "before" line at -1. */
export function captionText(scene: Scene, index: number, phases?: readonly ScenePhase[]): string {
  if (index < 0) return BEFORE_FIRST_ACTION;
  const event = eventsInOrder(scene)[index];
  if (!event) return BEFORE_FIRST_ACTION;
  const sentence = describeEvent(scene, event);
  const phase = phaseAt(phases, index);
  return phase ? `${phase.name}: ${sentence}` : sentence;
}

/**
 * The caption of a context scene that is paused at `t` (a pitch question, D-45): the latest event
 * the learner can see. Null when none has happened, because nothing moves and "press Play" would be
 * wrong there. The decision event is not in the cut scene, so its sentence never gives the answer.
 */
export function contextCaption(
  scene: Scene,
  t: number,
  phases?: readonly ScenePhase[],
): string | null {
  const index = eventIndexAt(scene, t);
  return index < 0 ? null : captionText(scene, index, phases);
}

/** Words as the lesson copy rules count them: runs of non-space characters. */
export function captionWordCount(text: string): number {
  return text.split(/\s+/).filter((w) => w.length > 0).length;
}

/**
 * The longest caption the phases can make over a scene: a phase's name with the longest event
 * sentence of the events it covers (up to the next phase), plus the sentence alone before the first
 * phase. Used by the content validator for the 20-word limit.
 */
export function longestCaption(
  scene: Scene,
  phases?: readonly ScenePhase[],
): { text: string; words: number } {
  const events = eventsInOrder(scene);
  let best = { text: "", words: 0 };
  events.forEach((_event, i) => {
    const text = captionText(scene, i, phases);
    const words = captionWordCount(text);
    if (words > best.words) best = { text, words };
  });
  return best;
}

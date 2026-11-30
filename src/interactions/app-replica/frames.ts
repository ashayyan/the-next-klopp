// The closed values of the app tour's practice copies (D-12, threat T-07-36). Pure and
// type-free of React, so the Zod props schema, the content validator (`<ReplicaFrame frame>`) and
// the components all read one list. Erasable TypeScript only.

/** The screens a practice copy can show: home, the short-session start screen, the recap, the bar. */
export const REPLICA_FRAMES = ["home", "short-session", "recap", "app-bar"] as const;
export type ReplicaFrameId = (typeof REPLICA_FRAMES)[number];

export function isReplicaFrame(value: unknown): value is ReplicaFrameId {
  return typeof value === "string" && (REPLICA_FRAMES as readonly string[]).includes(value);
}

/** The `callouts` values of `<ReplicaFrame>`: with the balloons and the list (default), or without. */
export const REPLICA_CALLOUT_MODES = ["on", "off"] as const;

/** The one control a live step asks the learner to use. */
export const REPLICA_TASKS = ["tap-short-session", "open-confusion", "none"] as const;
export type ReplicaTask = (typeof REPLICA_TASKS)[number];

/** The frame a task needs: the control it names lives on that screen. */
export const TASK_FRAME: Readonly<Record<Exclude<ReplicaTask, "none">, ReplicaFrameId>> = {
  "tap-short-session": "home",
  "open-confusion": "app-bar",
};

/** The first line inside every practice copy (UI-SPEC "App tour"). */
export const PRACTICE_LINE = "Practice copy. Nothing you do here changes your progress.";
/** The line the practice confusion popover shows in place of the real saving note (UI-SPEC E3). */
export const PRACTICE_NOTE_LINE = "Practice copy: this note is not saved.";

/** The numbered callouts of each frame, at most 3 (UI-SPEC V5). Only home carries any. */
export const REPLICA_CALLOUTS: Readonly<Record<ReplicaFrameId, readonly string[]>> = {
  home: [
    "One main action. On the real home it is the filled button.",
    "Short session, about 4 min",
    "I'm confused here",
  ],
  "short-session": [],
  recap: [],
  "app-bar": ["I'm confused here"],
};

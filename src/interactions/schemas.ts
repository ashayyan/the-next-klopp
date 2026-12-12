// Props schemas of the registered interactions (CONT-03), keyed by registry id. Pure Zod and nothing
// else: the content validator imports this file under Node (scripts/lib/content/context.ts) to check
// every step's `interaction.props` without loading the UI, and the registry imports it for the
// runtime check (05-RESEARCH Pitfall 4). Word limits are validator checks, not refinements here, so
// this file stays free of the word counter. Erasable TypeScript only.
import { z } from "zod";
import { dataRef, LESSON_STAGES, scenePhases } from "../schemas/lesson.ts";
import { REPLICA_FRAMES, REPLICA_TASKS, TASK_FRAME } from "./app-replica/frames.ts";

const kebabId = z
  .string()
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

/** `quiz-choice`: one item of the lesson's `quiz[]`, by id (rule `quiz-ref` checks it exists). */
export const quizChoiceProps = z.strictObject({ itemId: kebabId });

/**
 * `tap-pitch`: one `tap-pitch` item of the lesson's `quiz[]`, by id (rule `quiz-ref` checks that it
 * exists and has that type). The item's question is the prompt and its explanation the reveal text,
 * so one item serves a lesson step and a review card (D-19).
 */
export const tapPitchProps = z.strictObject({ itemId: kebabId });

/**
 * `arrange-shape`: one `arrange-shape` item of the lesson's `quiz[]`, by id (rule `quiz-ref` checks that
 * it exists and has that type). The item's question is the prompt, its players and targets the task
 * and its explanation the reveal text, so one item serves a lesson step and a review card (D-19).
 */
export const arrangeShapeProps = z.strictObject({ itemId: kebabId });

const text = (max: number) => z.string().min(1).max(max);
const metresX = z.number().min(0).max(105);
const metresY = z.number().min(0).max(68);

/**
 * A rectangle on the pitch in canonical metres, `[x0, y0, x1, y1]` (x along the 105 m length, y
 * across the 68 m width), the same shape as the drag-player target zone. A tap inside it picks the
 * option of `predict-then-reveal` with `target: "pitch"`.
 */
export const pitchZone = z
  .tuple([metresX, metresY, metresX, metresY])
  .refine(([x0, y0, x1, y1]) => x0 < x1 && y0 < y1, {
    message: "a zone is [x0, y0, x1, y1] with x0 < x1 and y0 < y1",
  });

const predictOption = z.strictObject({
  id: kebabId,
  label: text(120),
  zone: pitchZone.optional(),
});

/** The predict screen: the question, 2-4 options, the answer and the text the reveal screen shows. */
export const predictPhaseProps = z
  .strictObject({
    phase: z.literal("predict"),
    question: text(200),
    options: z.array(predictOption).min(2).max(4),
    answer: kebabId,
    revealText: text(400),
    target: z.enum(["options", "pitch"]).optional(),
  })
  .superRefine((p, ctx) => {
    const ids = p.options.map((o) => o.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({ code: "custom", path: ["options"], message: "option ids must be unique" });
    }
    if (!ids.includes(p.answer)) {
      ctx.addIssue({
        code: "custom",
        path: ["answer"],
        message: `answer “${p.answer}” is not one of the option ids`,
      });
    }
    if (p.target !== "pitch") return;
    p.options.forEach((o, i) => {
      if (o.zone) return;
      ctx.addIssue({
        code: "custom",
        path: ["options", i, "zone"],
        message: "every option needs a zone when target is pitch",
      });
    });
  });

/** The reveal screen: reads the guess locked in on `from`, the predict step right before it. */
export const revealPhaseProps = z.strictObject({
  phase: z.literal("reveal"),
  from: kebabId,
});

/** `predict-then-reveal` spans two screens: the predict step and the reveal step after it. */
export const predictThenRevealProps = z.discriminatedUnion("phase", [
  predictPhaseProps,
  revealPhaseProps,
]);

const orderItem = z.strictObject({ id: kebabId, label: text(120) });

/**
 * `order-sequence`: a prompt and 3-8 items to put in order (8 for the eight Lesson Loop stages, 07-17). `correctOrder` lists every item id once,
 * in the right order; the start order is a seeded shuffle of it (never already correct). Word limits
 * (at most 10 words an item) are a validator check, like the other copy limits.
 */
export const orderSequenceProps = z
  .strictObject({
    prompt: text(200),
    items: z.array(orderItem).min(3).max(8),
    correctOrder: z.array(kebabId).min(3).max(8),
  })
  .superRefine((p, ctx) => {
    const ids = p.items.map((i) => i.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({ code: "custom", path: ["items"], message: "item ids must be unique" });
    }
    const sameSet =
      p.correctOrder.length === ids.length &&
      new Set(p.correctOrder).size === ids.length &&
      p.correctOrder.every((id) => ids.includes(id));
    if (!sameSet) {
      ctx.addIssue({
        code: "custom",
        path: ["correctOrder"],
        message: "correctOrder must list every item id exactly once",
      });
    }
  });

/**
 * An authored Law scene, `authored:<id>` (08-17, D-06, ADR 0024): a file of content/scenes, not a
 * published data file, so it needs no entry in the lesson dataRefs.
 */
export const authoredRef = z.string().regex(/^authored:[a-z0-9]+(?:-[a-z0-9]+)*$/);

/**
 * `scene-playback`: a published scene by data ref, `<dataset>/<version>/<file>`, or an authored Law
 * scene, `authored:<id>`. The pitch, the playback bar and the legend come from the scene; a data-ref
 * file must be listed in the lesson dataRefs, an authored scene is labelled "Illustration, not match data."
 * `phases` (optional, D-45) names the phases of play, each anchored on a scene event, for the
 * caption under the bar; without it the caption is the latest event's sentence alone.
 * `window` (optional, D-31) is `[from, to]` in scene seconds: only that part plays, and the bar
 * spans only it. `from` must be below `to`; the clock also clamps it to the scene's length.
 */
export const scenePlaybackProps = z.strictObject({
  scene: z.union([dataRef, authoredRef]),
  phases: scenePhases.optional(),
  window: z
    .tuple([z.number().min(0).max(3600), z.number().min(0).max(3600)])
    .refine(([from, to]) => from < to, { message: "window must start before it ends" })
    .optional(),
});

const dragPlayerOne = z.strictObject({
  id: kebabId,
  label: text(24),
  team: z.enum(["a", "b"]),
  x: metresX,
  y: metresY,
});

/**
 * `drag-player`: 1-6 players the learner can move and a target. The target names one player, a
 * zone `[x0, y0, x1, y1]` in canonical metres (the same shape as a pitch zone of predict-then-reveal)
 * and the zone's label, which is drawn on the pitch. That player must start outside the zone, so the
 * task is never done before the learner acts. An optional `ball` sits fixed on the board; the id
 * "ball" is then reserved and no player may use it.
 */
export const dragPlayerProps = z
  .strictObject({
    players: z.array(dragPlayerOne).min(1).max(6),
    ball: z.strictObject({ x: metresX, y: metresY }).optional(),
    target: z.strictObject({ player: kebabId, zone: pitchZone, label: text(40) }),
  })
  .superRefine((p, ctx) => {
    const ids = p.players.map((player) => player.id);
    if (p.ball && ids.includes("ball")) {
      ctx.addIssue({
        code: "custom",
        path: ["players"],
        message: "ball is reserved for the fixed ball",
      });
    }
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({ code: "custom", path: ["players"], message: "player ids must be unique" });
    }
    const mover = p.players.find((player) => player.id === p.target.player);
    if (!mover) {
      ctx.addIssue({
        code: "custom",
        path: ["target", "player"],
        message: `target player “${p.target.player}” is not one of the players`,
      });
      return;
    }
    const [x0, y0, x1, y1] = p.target.zone;
    if (mover.x >= x0 && mover.x <= x1 && mover.y >= y0 && mover.y <= y1) {
      ctx.addIssue({
        code: "custom",
        path: ["players"],
        message: "the target player must start outside the target zone",
      });
    }
  });

/** `converter-probe`: the Phase 3 probe; `provider` is the provider the select starts on. */
export const converterProbeProps = z.strictObject({
  provider: z.enum(["statsbomb", "opta", "wyscout", "tracking-metres"]).optional(),
});

/**
 * `pitch-size` (07 D-05): two steppers (touchline length, goal line length) drive one value
 * `{ length, width }` inside the Law 1 ranges, and a readout says whether the size is allowed under
 * Law 1, for international matches and against Premier League Rule K.17. `display` draws bounds
 * only; `interactive` is the default. `snap` is the step in whole metres. `prompt` is at most 25
 * words (a validator check, like the other copy limits).
 */
export const pitchSizeProps = z.strictObject({
  mode: z.enum(["display", "interactive"]).default("interactive"),
  start: z
    .strictObject({
      length: z.number().int().min(90).max(120),
      width: z.number().int().min(45).max(90),
    })
    .refine((size) => size.length > size.width, {
      message: "the touchline is longer than the goal line (Law 1)",
    })
    .optional(),
  snap: z.number().int().min(1).max(5).optional(),
  bounds: z
    .array(
      z.strictObject({
        length: z.number().int().min(90).max(120),
        width: z.number().int().min(45).max(90),
        label: text(40),
      }),
    )
    .max(4)
    .optional(),
  prompt: text(200).optional(),
});

/**
 * `pitch-explorer` (08-09, D-11): the learner taps or steps through the Law 1 markings and reads each
 * one's sizes. `markings` is the order of the stops (default all eight, in Law 1 order), `start` the
 * one the explorer opens on (default the first), `prompt` at most 25 words (a validator check). The
 * figures come from `LAW1`, never from props. The ids repeat model.ts `MARKING_IDS`, so this file stays
 * free of the geometry; a test holds the two lists equal.
 */
const markingId = z.enum([
  "halfway-line",
  "centre-circle",
  "penalty-area",
  "goal-area",
  "penalty-mark",
  "penalty-arc",
  "corner-arc",
  "goal",
]);
export const pitchExplorerProps = z
  .strictObject({
    markings: z.array(markingId).min(1).max(8).optional(),
    start: markingId.optional(),
    prompt: text(200).optional(),
  })
  .superRefine((p, ctx) => {
    const markings = p.markings ?? [];
    if (new Set(markings).size !== markings.length) {
      ctx.addIssue({ code: "custom", path: ["markings"], message: "markings must not repeat" });
    }
    if (p.start !== undefined && p.markings !== undefined && !p.markings.includes(p.start)) {
      ctx.addIssue({
        code: "custom",
        path: ["start"],
        message: "start must be one of the markings",
      });
    }
  });

/**
 * `offside-line` (08.1, T1-01): the Law 11 position/offence/judge demo. Position mode is driven by
 * presets plus explicit canonical-metre overrides; offence variants and judge frames reference
 * authored scenes through the same `authored:<id>` text contract the Vite plugin scans.
 */
const authoredSceneRef = z.string().regex(/^authored:[a-z0-9]+(?:-[a-z0-9]+)*$/);
const involvement = z.enum([
  "stays-out",
  "plays-ball",
  "blocks-view",
  "rebound",
  "deliberate-save",
  "deliberate-play",
  "unsuccessful-deliberate-play",
  "restart",
]);
export const offsideLineProps = z.strictObject({
  mode: z.enum(["position", "offence", "judge"]),
  preset: z
    .enum(["level", "ahead", "not-ahead-of-ball", "own-half", "restart", "free"])
    .default("ahead"),
  defenderX: z.number().min(0).max(105).optional(),
  ballX: z.number().min(0).max(105).optional(),
  start: z.number().min(40).max(104).optional(),
  prompt: text(200).optional(),
  /** The entity under judgement in offence mode: required there, ignored in position mode. */
  attacker: kebabId.optional(),
  variants: z
    .array(
      z.strictObject({
        involvement,
        scene: authoredSceneRef,
        /** The event a team-mate plays or touches the ball: the offside line freezes here. */
        ballPlayed: kebabId,
        /** The event the verdict waits for: the read-out appears once the clock passes it. */
        decisive: kebabId,
      }),
    )
    .min(1)
    .optional(),
  frames: z
    .array(
      z.strictObject({
        itemId: kebabId,
        scene: authoredSceneRef,
        t: z.number().min(0),
        // biome-ignore lint/suspicious/noThenProperty: a frame narration field of the Law content, never a Promise
        then: text(120),
        description: text(400),
        involvement,
      }),
    )
    .length(4)
    .optional(),
});
export type OffsideLineProps = z.infer<typeof offsideLineProps>;

/**
 * `app-replica` (D-12): one practice copy of a real screen with the one control a step asks the
 * learner to use. A task names the screen its control lives on, so a mismatched pair is refused.
 */
export const appReplicaProps = z
  .strictObject({
    frame: z.enum(REPLICA_FRAMES),
    task: z.enum(REPLICA_TASKS),
  })
  .superRefine((p, ctx) => {
    if (p.task === "none") return;
    const need = TASK_FRAME[p.task];
    if (p.frame === need) return;
    ctx.addIssue({
      code: "custom",
      path: ["frame"],
      message: `task “${p.task}” needs frame “${need}”`,
    });
  });

/**
 * `loop-steps` (07-17, D-15): the Lesson Loop diagram. `stages` is one entry per Lesson Loop stage in
 * order (the validator checks the order and the 20-word limit of each `line`); `stepId` names the step
 * of the `source` lesson the stage card shows, and `scene` is the published scene its Do still draws.
 */
export const loopStepsProps = z.strictObject({
  source: kebabId,
  scene: dataRef.optional(),
  stages: z
    .array(z.strictObject({ stage: z.enum(LESSON_STAGES), stepId: kebabId, line: text(200) }))
    .length(LESSON_STAGES.length),
});

/**
 * `watch-gym-clip` (08-11, D-35, D-39): one Watch Gym mission embedded in a lesson step, by id. The
 * validator (08-15) checks the mission exists, and that a shipped lesson names a shipped mission; an
 * unknown id at run time shows the clip data error panel (T-08-25).
 */
export const watchGymClipProps = z.strictObject({ missionId: kebabId });

export type QuizChoiceProps = z.infer<typeof quizChoiceProps>;
export type WatchGymClipProps = z.infer<typeof watchGymClipProps>;
export type TapPitchProps = z.infer<typeof tapPitchProps>;
export type AppReplicaProps = z.infer<typeof appReplicaProps>;
export type ArrangeShapeProps = z.infer<typeof arrangeShapeProps>;
export type OrderItem = z.infer<typeof orderItem>;
export type OrderSequenceProps = z.infer<typeof orderSequenceProps>;
export type ScenePlaybackProps = z.infer<typeof scenePlaybackProps>;
export type DragPlayerProps = z.infer<typeof dragPlayerProps>;
export type ConverterProbeProps = z.infer<typeof converterProbeProps>;
export type LoopStepsProps = z.infer<typeof loopStepsProps>;
export type PitchSizeProps = z.infer<typeof pitchSizeProps>;
export type PitchExplorerProps = z.infer<typeof pitchExplorerProps>;
export type PitchZone = z.infer<typeof pitchZone>;
export type PredictOption = z.infer<typeof predictOption>;
export type PredictPhaseProps = z.infer<typeof predictPhaseProps>;
export type RevealPhaseProps = z.infer<typeof revealPhaseProps>;
export type PredictThenRevealProps = z.infer<typeof predictThenRevealProps>;

/** Every registered interaction id and its props schema. The registry holds one entry per key. */
export const INTERACTION_PROPS: Readonly<Record<string, z.ZodType>> = {
  "quiz-choice": quizChoiceProps,
  "predict-then-reveal": predictThenRevealProps,
  "order-sequence": orderSequenceProps,
  "scene-playback": scenePlaybackProps,
  "drag-player": dragPlayerProps,
  "converter-probe": converterProbeProps,
  "tap-pitch": tapPitchProps,
  "arrange-shape": arrangeShapeProps,
  "pitch-size": pitchSizeProps,
  "pitch-explorer": pitchExplorerProps,
  "app-replica": appReplicaProps,
  "loop-steps": loopStepsProps,
  "watch-gym-clip": watchGymClipProps,
  "offside-line": offsideLineProps,
};

/** The first problem of a failed parse, as "<path>: <message>" (the path is left out at the root). */
export function firstIssue(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return "invalid settings";
  const path = issue.path.map(String).join(".");
  return path ? `${path}: ${issue.message}` : issue.message;
}

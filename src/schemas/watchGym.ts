// Watch Gym mission contract (WG-04, D-24, D-25, ADR 0008): a hand-written Zod 4 mirror of
// schemas/watch-gym.schema.json. One shape holds every level (1-5) and every format (clip, sequence,
// condensed, half, full), so Levels 2-5 need no schema change. The Level 1 limits (one question
// asked before play, a 10-30 s window inside the scene, format clip, a pitch answer kind, word and
// length limits, a shippable dataset, no Premier League wording for other leagues) are validator
// rules (scripts/lib/content/rules/watch-gym.ts), not schema rules. Like src/schemas/lesson.ts this
// file must not import ./contracts.ts (a back-import would be circular); the dual-validator test
// (schemas/schemas.test.ts) keeps it aligned with the JSON Schema.
import { z } from "zod";
import { LESSON_STATUSES } from "./lesson.ts";

const kebabId = z
  .string()
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const isoDate = z.iso.date();
const text = (max: number) => z.string().min(1).max(max);

/** Mirrors `uniqueItems: true`. */
function unique<T extends z.ZodType>(item: T) {
  return z.array(item).refine((a) => new Set(a).size === a.length, {
    message: "items must be unique",
  });
}

/** The id the "Your own clip" practice page uses in attempts; no mission may take it. */
export const OWN_CLIP_ID = "own-clip";

export const MISSION_FORMATS = ["clip", "sequence", "condensed", "half", "full"] as const;
export const ANSWER_KINDS = ["tap-point", "pick-player", "pick-zone", "choice"] as const;

/** A time in seconds from the start of the scene or the match. */
const seconds = z.number().min(0).max(10800);
const window = z.tuple([seconds, seconds]);
const versionTag = z.string().regex(/^v\d+-[a-z0-9]+$/);

/** Pitch geometry in canonical metres: x along the 105 m length, y across the 68 m width. */
const pitchX = z.number().min(0).max(105);
const pitchY = z.number().min(0).max(68);
const toleranceMetres = z.number().min(1).max(20);
const attackDirection = z.enum(["plus-x", "minus-x"]);
/** A tap-pitch grid cell, `c<col>-r<row>` (6 columns by 4 rows, src/interactions/tap-pitch/cells.ts). */
const cellId = z.string().regex(/^c[0-5]-r[0-3]$/);

/** A reconstruction of a published scene: the dataset version, the catalog scene id and the played window. */
export const reconstructionSchema = z.strictObject({
  dataset: kebabId,
  version: versionTag,
  scene: kebabId,
  window,
});

export const answerSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("tap-point"),
    x: pitchX,
    y: pitchY,
    tolerance: toleranceMetres,
  }),
  z.strictObject({ kind: z.literal("pick-player"), entity: kebabId, at: seconds }),
  z.strictObject({
    kind: z.literal("pick-zone"),
    cells: unique(cellId).min(1).max(24),
    zoneName: text(40),
    attack: attackDirection.optional(),
  }),
  z.strictObject({
    kind: z.literal("choice"),
    options: z
      .array(z.strictObject({ id: kebabId, label: text(120) }))
      .min(2)
      .max(4),
    answer: kebabId,
  }),
]);

export const questionSchema = z.strictObject({
  id: kebabId,
  prompt: text(160),
  /** `before` asks the question ahead of play; a number asks it that many seconds in. */
  askAt: z.union([z.literal("before"), seconds]),
  answer: answerSchema,
  revealText: text(300),
  sources: unique(kebabId).min(1),
});

export const missionSchema = z.strictObject({
  schemaVersion: z.literal(1),
  id: kebabId,
  level: z.number().int().min(1).max(5),
  format: z.enum(MISSION_FORMATS),
  title: text(60),
  concepts: unique(kebabId).min(1),
  chapterId: kebabId.optional(),
  status: z.enum(LESSON_STATUSES),
  author: text(120),
  media: z.strictObject({
    reconstruction: reconstructionSchema.optional(),
    local: z
      .strictObject({
        match: text(80),
        date: isoDate,
        minute: z.number().int().min(0).max(130),
      })
      .optional(),
  }),
  /** Required (ADR 0008): a clip whose local file is missing plays this reconstruction. */
  fallback: reconstructionSchema,
  dataset: kebabId,
  league: text(60),
  mission: z.array(text(80)).min(1).max(3),
  questions: z
    .array(questionSchema)
    .min(1)
    .max(30)
    // Ids are unique inside a mission; JSON Schema cannot say so for a property of an object.
    .refine((a) => new Set(a.map((q) => q.id)).size === a.length, {
      message: "question ids must be unique",
    }),
  blocks: z
    .array(z.strictObject({ start: seconds, end: seconds, focus: text(80) }))
    .max(12)
    .optional(),
  noteTemplate: z.array(text(120)).max(12).optional(),
  credits: text(400),
});

export type Reconstruction = z.infer<typeof reconstructionSchema>;
export type MissionAnswer = z.infer<typeof answerSchema>;
export type MissionQuestion = z.infer<typeof questionSchema>;
export type Mission = z.infer<typeof missionSchema>;
export type MissionFormat = (typeof MISSION_FORMATS)[number];
export type AnswerKind = (typeof ANSWER_KINDS)[number];

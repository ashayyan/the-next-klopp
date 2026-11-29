// Strict Zod row schemas for the eight tables of the tnk database (D-02, D-22, D-24, D-41). Every date
// is an ISO string (ADR 0003): instants are UTC date-times, learner days are YYYY-MM-DD. Unknown keys
// are refused, so a typo or a smuggled field fails at the edge. Row types come from here; the
// export format (plan 06-03) validates the same schemas. No key may name a streak or a run of days
// (PROG-03, src/progress/no-streak.test.ts).
//
// This module defines its own small helpers instead of importing src/schemas/contracts.ts, which
// pulls in the scene schema and would reach the shell chunk.
import { z } from "zod";

/** The Lesson Loop stages in order; a test keeps this equal to LESSON_STAGES in src/schemas/lesson.ts. */
export const LOOP_STAGES = [
  "hook",
  "see",
  "touch",
  "predict",
  "reveal",
  "do",
  "lock-in",
  "connect",
] as const;

const id = z.string().min(1).max(120);
/** `<lessonId>/<itemId>`: two ids of up to 80 characters each can reach 161, so it has its own bound (WR-A02). */
const cardId = z.string().min(3).max(240);
const instant = z.iso.datetime();
const day = z.iso.date();
const skills = z.array(z.string().min(1).max(80)).max(20);
const stage = z.enum(LOOP_STAGES);
const point = z.strictObject({ x: z.number(), y: z.number() });
const theme = z.enum(["system", "light", "dark"]);

/** Settings: a closed set of version 1 keys, each with its own value schema (D-04). */
export const REVIEW_CAPS = [5, 10, 15, 20, 25, 30] as const;

export const queueValueSchema = z.strictObject({
  day,
  ids: z.array(cardId).max(30),
  answered: z.array(cardId).max(30),
});
const lastUnitValue = z.strictObject({
  kind: z.enum(["lesson-screen", "review", "short-session"]),
  day,
  lessonId: id.optional(),
  stepId: id.optional(),
  count: z.number().int().min(0).optional(),
});
const badgeValue = z.strictObject({ earnedAt: instant, lessonIds: z.array(id).max(200) });

export const settingRowSchema = z.union([
  z.strictObject({ key: z.literal("focus"), value: z.boolean() }),
  z.strictObject({ key: z.literal("captions"), value: z.boolean() }),
  z.strictObject({ key: z.literal("reviewCap"), value: z.literal([...REVIEW_CAPS]) }),
  z.strictObject({ key: z.literal("lastExportAt"), value: instant }),
  z.strictObject({ key: z.literal("persist"), value: z.enum(["granted", "refused"]) }),
  z.strictObject({ key: z.literal("queue"), value: queueValueSchema }),
  z.strictObject({ key: z.literal("lastUnit"), value: lastUnitValue }),
  z.strictObject({ key: z.string().regex(/^badge:[a-z0-9]+(?:-[a-z0-9]+)*$/), value: badgeValue }),
]);

export const lessonProgressRowSchema = z.strictObject({
  lessonId: id,
  lessonVersion: z.number().int().min(1),
  stepId: id,
  stage,
  doneStepIds: z.array(id).max(40),
  startedAt: instant,
  updatedAt: instant,
  finishedAt: instant.optional(),
});

/** The ts-fsrs v6 card fields, dates as ISO strings (the adapter converts, ADR 0003). */
const fsrsCardSchema = z.strictObject({
  stability: z.number(),
  difficulty: z.number(),
  state: z.number().int().min(0).max(3),
  scheduleStatus: z.string().max(20),
  dueAt: instant,
  lastReviewAt: instant.nullable(),
  reps: z.number().int().min(0),
  lapses: z.number().int().min(0),
  scheduledDays: z.number().min(0),
  learningStep: z.number().int().min(0),
});

/** The ts-fsrs v6 revlog fields: the card state before the review. */
const fsrsRevlogSchema = z.strictObject({
  stability: z.number(),
  difficulty: z.number(),
  dueAt: instant,
  lastReviewAt: instant.nullable(),
  reviewTime: instant,
  scheduleStatus: z.string().max(20),
  rating: z.number().int().min(0).max(4),
  state: z.number().int().min(0).max(3),
  scheduledDays: z.number().min(0),
  learningStep: z.number().int().min(0),
});

const itemType = z.enum(["choice", "tap-pitch", "arrange-shape"]);

export const cardRowSchema = z.strictObject({
  /** `<lessonId>/<itemId>`; frozen quiz item ids keep it stable. */
  cardId,
  lessonId: id,
  itemId: id,
  itemType,
  /** Tracks are `tNN-name` and not bounded by the lesson spec, so this is as wide as a card id. */
  track: z.string().min(1).max(240),
  chapter: id,
  skills,
  modelVersion: z.literal("FSRS-6"),
  /** The learner day the card is due, so "due today" is a string comparison (D-08). */
  dueDay: day,
  fsrs: fsrsCardSchema,
});

export const reviewLogRowSchema = z.strictObject({
  id: z.number().int().optional(),
  cardId,
  modelVersion: z.literal("FSRS-6"),
  rating: z.number().int().min(1).max(4),
  /** The real instant of the review. */
  reviewedAt: instant,
  /** The learner day it counts for. */
  learnerDay: day,
  /** Whether "Show the answer" was pressed before answering. */
  shown: z.boolean(),
  revlog: fsrsRevlogSchema,
});

/** Fields every attempt carries (D-41). */
const attemptShared = {
  id: z.number().int().optional(),
  lessonVersion: z.number().int().min(1).optional(),
  stepId: id.optional(),
  itemId: id.optional(),
  stage: stage.optional(),
  skills,
  correct: z.boolean(),
  errorM: z.number().min(0).optional(),
  ms: z.number().int().min(0),
  choiceId: id.optional(),
  predictionText: z.string().max(200).optional(),
  at: instant,
};

const lessonAttempt = (kind: "predict" | "quiz") =>
  z.strictObject({ ...attemptShared, kind: z.literal(kind), lessonId: id });

export const attemptRowSchema = z.discriminatedUnion("kind", [
  lessonAttempt("predict"),
  lessonAttempt("quiz"),
  z.strictObject({
    ...attemptShared,
    kind: z.literal("review"),
    lessonId: id,
    itemType,
  }),
  z.strictObject({
    ...attemptShared,
    kind: z.literal("tap-pitch"),
    lessonId: id,
    tap: point.optional(),
  }),
  z.strictObject({
    ...attemptShared,
    kind: z.literal("arrange-shape"),
    lessonId: id,
    positions: z
      .array(point.extend({ id: id }))
      .max(11)
      .optional(),
    errorsM: z.array(z.number().min(0)).max(11).optional(),
  }),
  z.strictObject({
    ...attemptShared,
    kind: z.literal("watch-gym"),
    lessonId: id.optional(),
    payload: z.strictObject({
      clipId: id,
      tap: point.optional(),
      errorM: z.number().min(0).optional(),
    }),
  }),
]);

export const studyDayRowSchema = z.strictObject({
  day,
  units: z.number().int().min(0),
  minutes: z.number().int().min(0),
  lowEnergy: z.boolean(),
});

export const noteRowSchema = z.strictObject({
  id: z.number().int().optional(),
  lessonId: id.optional(),
  stepId: id.optional(),
  createdAt: instant,
  text: z.string().max(2000),
});

export const feedbackRowSchema = z.strictObject({
  id: z.number().int().optional(),
  createdAt: instant,
  route: z.string().max(200),
  lessonId: id.optional(),
  lessonVersion: z.number().int().min(1).optional(),
  stepId: id.optional(),
  stage: stage.optional(),
  interactionId: id.optional(),
  sceneT: z.number().min(0).optional(),
  focus: z.boolean(),
  theme,
  viewportWidth: z.number().int().min(0),
  appVersion: z.string().max(40),
  note: z.string().max(1000),
});

export const ROW_SCHEMAS = {
  settings: settingRowSchema,
  lessonProgress: lessonProgressRowSchema,
  cards: cardRowSchema,
  reviewLogs: reviewLogRowSchema,
  attempts: attemptRowSchema,
  studyDays: studyDayRowSchema,
  notes: noteRowSchema,
  feedback: feedbackRowSchema,
} as const;

export type SettingRow = z.infer<typeof settingRowSchema>;
export type QueueValue = z.infer<typeof queueValueSchema>;
export type LessonProgressRow = z.infer<typeof lessonProgressRowSchema>;
export type CardRow = z.infer<typeof cardRowSchema>;
export type ReviewLogRow = z.infer<typeof reviewLogRowSchema>;
export type AttemptRow = z.infer<typeof attemptRowSchema>;
export type StudyDayRow = z.infer<typeof studyDayRowSchema>;
export type NoteRow = z.infer<typeof noteRowSchema>;
export type FeedbackRow = z.infer<typeof feedbackRowSchema>;

// ---- export file, version 1 (D-04, plan 06-03) -------------------------------------------------------

/** The eight tables of the file, in the order of the database. A test keeps this equal to `TABLE_NAMES`. */
export const EXPORT_TABLES = [
  "settings",
  "lessonProgress",
  "cards",
  "reviewLogs",
  "attempts",
  "studyDays",
  "notes",
  "feedback",
] as const;

/** Newest export format this build reads; a file with a greater `exportSchemaVersion` is refused. */
export const EXPORT_SCHEMA_VERSION = 1;
/** Rows one table may hold in a file; more is refused (T-06-09). */
export const MAX_ROWS_PER_TABLE = 100_000;

/**
 * dexie-export-import annotates rows that hold arrays or other typed values with `$types`. The
 * annotation is not part of a row, so it is removed before the strict row schema looks at it.
 */
function stripTypes(value: unknown): unknown {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return value;
  const { $types: _annotation, ...row } = value as Record<string, unknown>;
  return row;
}

function rowsOf<S extends z.ZodType>(table: S) {
  return z.array(z.preprocess(stripTypes, table)).max(MAX_ROWS_PER_TABLE);
}

function tableOf<N extends (typeof EXPORT_TABLES)[number], S extends z.ZodType>(name: N, rows: S) {
  return z.strictObject({
    tableName: z.literal(name),
    inbound: z.literal(true),
    rows: rowsOf(rows),
  });
}

/**
 * The export file. Same layout as `exportDB` of dexie-export-import (so Dexie tooling can read it)
 * plus the top-level `meta`. Every row is checked by its table's row schema, so a file that passes
 * can be written without a second look. schemas/progress-export.schema.json is the JSON Schema
 * mirror; a table named twice is refused here only (JSON Schema cannot say "unique tableName").
 */
export const progressExportSchema = z
  .strictObject({
    formatName: z.literal("dexie"),
    formatVersion: z.literal(1),
    meta: z.strictObject({
      format: z.literal("tnk-progress"),
      exportSchemaVersion: z.literal(EXPORT_SCHEMA_VERSION),
      appVersion: z.string().max(40),
      exportedAt: instant,
    }),
    data: z.strictObject({
      databaseName: z.literal("tnk"),
      databaseVersion: z.number().int().min(1),
      tables: z
        .array(
          z.strictObject({
            name: z.enum(EXPORT_TABLES),
            schema: z.string().max(200),
            rowCount: z.number().int().min(0),
          }),
        )
        .max(8),
      data: z
        .array(
          z.discriminatedUnion("tableName", [
            tableOf("settings", settingRowSchema),
            tableOf("lessonProgress", lessonProgressRowSchema),
            tableOf("cards", cardRowSchema),
            tableOf("reviewLogs", reviewLogRowSchema),
            tableOf("attempts", attemptRowSchema),
            tableOf("studyDays", studyDayRowSchema),
            tableOf("notes", noteRowSchema),
            tableOf("feedback", feedbackRowSchema),
          ]),
        )
        .max(8),
    }),
  })
  .refine(
    (file) => {
      const names = file.data.data.map((entry) => entry.tableName);
      return new Set(names).size === names.length;
    },
    { path: ["data", "data"], message: "a table appears twice" },
  );

export type ProgressExportFile = z.infer<typeof progressExportSchema>;

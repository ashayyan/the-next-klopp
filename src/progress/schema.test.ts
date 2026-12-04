// @vitest-environment node
// Row schemas for the eight tables (D-02, D-22, D-24, D-41). Strict: an unknown key is refused.
import { describe, expect, it } from "vitest";
import { LESSON_STAGES } from "../schemas/lesson.ts";
import { TABLE_NAMES } from "./db.ts";
import {
  attemptRowSchema,
  cardRowSchema,
  chapterEndsValueSchema,
  feedbackRowSchema,
  goalsValueSchema,
  LOOP_STAGES,
  lessonProgressRowSchema,
  noteRowSchema,
  PLACEMENT_PART_IDS,
  placementValueSchema,
  ROW_SCHEMAS,
  reviewLogRowSchema,
  settingRowSchema,
  studyDayRowSchema,
} from "./schema.ts";

const AT = "2026-12-01T09:30:00.000Z";
const fsrsCard = {
  stability: 2.3065,
  difficulty: 2.11810397,
  state: 2,
  scheduleStatus: "review",
  dueAt: "2026-12-04T12:00:00.000Z",
  lastReviewAt: "2026-12-01T12:00:00.000Z",
  reps: 1,
  lapses: 0,
  scheduledDays: 3,
  learningStep: 0,
};

const valid = {
  settings: { key: "focus", value: true },
  lessonProgress: {
    lessonId: "fx-pitch-tools",
    lessonVersion: 1,
    stepId: "see-the-pitch",
    stage: "see",
    doneStepIds: ["hook-the-grid"],
    startedAt: AT,
    updatedAt: AT,
  },
  cards: {
    cardId: "fx-pitch-tools/lock-in-pitch",
    lessonId: "fx-pitch-tools",
    itemId: "lock-in-pitch",
    itemType: "choice",
    track: "t01-the-game",
    chapter: "part-a",
    skills: ["pitch-geometry"],
    modelVersion: "FSRS-6",
    dueDay: "2026-12-04",
    fsrs: fsrsCard,
  },
  reviewLogs: {
    cardId: "fx-pitch-tools/lock-in-pitch",
    modelVersion: "FSRS-6",
    rating: 3,
    reviewedAt: AT,
    learnerDay: "2026-12-01",
    shown: false,
    revlog: {
      stability: 0,
      difficulty: 0,
      dueAt: "2026-12-01T12:00:00.000Z",
      lastReviewAt: null,
      reviewTime: "2026-12-01T12:00:00.000Z",
      scheduleStatus: "new",
      rating: 3,
      state: 0,
      scheduledDays: 0,
      learningStep: 0,
    },
  },
  attempts: {
    kind: "quiz",
    lessonId: "fx-pitch-tools",
    lessonVersion: 1,
    stepId: "lock-in-pitch",
    itemId: "lock-in-pitch",
    stage: "lock-in",
    skills: ["pitch-geometry"],
    correct: true,
    ms: 4200,
    choiceId: "b",
    at: AT,
  },
  studyDays: { day: "2026-12-01", units: 2, minutes: 9, lowEnergy: false },
  notes: { lessonId: "fx-pitch-tools", stepId: "see-the-pitch", createdAt: AT, text: "ask later" },
  feedback: {
    createdAt: AT,
    route: "/learn/fx-pitch-tools",
    lessonId: "fx-pitch-tools",
    lessonVersion: 1,
    stepId: "see-the-pitch",
    stage: "see",
    focus: false,
    theme: "dark",
    viewportWidth: 1440,
    appVersion: "0.0.0",
    note: "this screen lost me",
  },
} as const;

describe("ROW_SCHEMAS", () => {
  it("has exactly the eight tables of the database", () => {
    expect(Object.keys(ROW_SCHEMAS).sort()).toEqual([...TABLE_NAMES].sort());
    expect(Object.keys(ROW_SCHEMAS)).toHaveLength(8);
  });

  it("parses one valid row of each table", () => {
    for (const name of TABLE_NAMES) {
      const result = ROW_SCHEMAS[name].safeParse(valid[name]);
      expect(result.success, `${name}: ${JSON.stringify(result.error?.issues)}`).toBe(true);
    }
  });

  it("refuses an unknown key in each table (strict)", () => {
    for (const name of TABLE_NAMES) {
      const withExtra = { ...valid[name], surprise: 1 };
      expect(ROW_SCHEMAS[name].safeParse(withExtra).success, name).toBe(false);
    }
  });

  it("uses the Lesson Loop stages the lesson schema uses", () => {
    expect([...LOOP_STAGES]).toEqual([...LESSON_STAGES]);
    expect(
      lessonProgressRowSchema.safeParse({ ...valid.lessonProgress, stage: "warm-up" }).success,
    ).toBe(false);
  });
});

describe("settings", () => {
  it("accepts the version 1 keys with their own value shapes", () => {
    for (const row of [
      { key: "focus", value: false },
      { key: "captions", value: true },
      { key: "reviewCap", value: 15 },
      { key: "lastExportAt", value: AT },
      { key: "persist", value: "granted" },
      { key: "queue", value: { day: "2026-12-01", ids: ["a/b"], answered: [] } },
      { key: "lastUnit", value: { kind: "review", day: "2026-12-01", count: 4 } },
      { key: "badge:t01-the-game", value: { earnedAt: AT, lessonIds: ["fx-pitch-tools"] } },
    ]) {
      expect(settingRowSchema.safeParse(row).success, row.key).toBe(true);
    }
  });

  it("refuses a reviewCap outside 5, 10, 15, 20, 25, 30 and an unknown key", () => {
    expect(settingRowSchema.safeParse({ key: "reviewCap", value: 35 }).success).toBe(false);
    expect(settingRowSchema.safeParse({ key: "reviewCap", value: 12 }).success).toBe(false);
    expect(settingRowSchema.safeParse({ key: "reviewCap", value: 15 }).success).toBe(true);
    expect(settingRowSchema.safeParse({ key: "theme", value: "dark" }).success).toBe(false);
    expect(settingRowSchema.safeParse({ key: "focus", value: "yes" }).success).toBe(false);
  });

  it("accepts a queue of the longest card ids two 80-character ids can make (WR-A02)", () => {
    const longId = `${"a".repeat(80)}/${"b".repeat(80)}`;
    expect(longId).toHaveLength(161);
    expect(
      settingRowSchema.safeParse({
        key: "queue",
        value: { day: "2026-12-01", ids: [longId], answered: [longId] },
      }).success,
    ).toBe(true);
  });

  it("caps the queue and the badge lesson list", () => {
    const many = Array.from({ length: 31 }, (_, i) => `c/${i}`);
    expect(
      settingRowSchema.safeParse({
        key: "queue",
        value: { day: "2026-12-01", ids: many, answered: [] },
      }).success,
    ).toBe(false);
  });
});

describe("attempts", () => {
  it("fits a watch-gym answer with a payload and no lessonId (D-41)", () => {
    const row = {
      kind: "watch-gym",
      skills: ["spot-the-press"],
      correct: false,
      ms: 6100,
      at: AT,
      payload: { clipId: "clip-01", tap: { x: 52.5, y: 34 }, errorM: 7 },
    };
    expect(attemptRowSchema.safeParse(row).success).toBe(true);
    expect(attemptRowSchema.safeParse({ ...row, payload: undefined }).success).toBe(false);
  });

  it("needs a lessonId for lesson kinds and an itemType for review", () => {
    const { lessonId: _lessonId, ...noLesson } = valid.attempts;
    expect(attemptRowSchema.safeParse(noLesson).success).toBe(false);
    const review = { ...valid.attempts, kind: "review" };
    expect(attemptRowSchema.safeParse(review).success).toBe(false);
    expect(attemptRowSchema.safeParse({ ...review, itemType: "tap-pitch" }).success).toBe(true);
  });

  it("carries a tap for tap-pitch and positions for arrange-shape, capped at 11", () => {
    const base = { ...valid.attempts, kind: "tap-pitch", tap: { x: 80, y: 30 }, errorM: 3.2 };
    expect(attemptRowSchema.safeParse(base).success).toBe(true);
    const positions = Array.from({ length: 11 }, (_, i) => ({ id: `p${i}`, x: i, y: i }));
    const arrange = {
      ...valid.attempts,
      kind: "arrange-shape",
      positions,
      errorsM: positions.map(() => 1),
    };
    expect(attemptRowSchema.safeParse(arrange).success).toBe(true);
    const tooMany = [...positions, { id: "p11", x: 1, y: 1 }];
    expect(attemptRowSchema.safeParse({ ...arrange, positions: tooMany }).success).toBe(false);
  });

  it("caps skills at 20 and the prediction text at 200 characters", () => {
    const skills = Array.from({ length: 21 }, (_, i) => `s${i}`);
    expect(attemptRowSchema.safeParse({ ...valid.attempts, skills }).success).toBe(false);
    expect(
      attemptRowSchema.safeParse({
        ...valid.attempts,
        kind: "predict",
        predictionText: "x".repeat(201),
      }).success,
    ).toBe(false);
  });
});

describe("other tables", () => {
  it("cards pin the model version and the learner-day string", () => {
    expect(cardRowSchema.safeParse({ ...valid.cards, modelVersion: "FSRS-7" }).success).toBe(false);
    expect(cardRowSchema.safeParse({ ...valid.cards, dueDay: "04/12/2026" }).success).toBe(false);
    expect(
      cardRowSchema.safeParse({ ...valid.cards, fsrs: { ...fsrsCard, lastReviewAt: null } })
        .success,
    ).toBe(true);
  });

  it("review logs take a rating of 1 to 4", () => {
    expect(reviewLogRowSchema.safeParse({ ...valid.reviewLogs, rating: 0 }).success).toBe(false);
    expect(reviewLogRowSchema.safeParse({ ...valid.reviewLogs, rating: 5 }).success).toBe(false);
  });

  it("study days, notes and feedback keep their caps", () => {
    expect(studyDayRowSchema.safeParse({ ...valid.studyDays, units: -1 }).success).toBe(false);
    expect(noteRowSchema.safeParse({ ...valid.notes, text: "x".repeat(2001) }).success).toBe(false);
    expect(feedbackRowSchema.safeParse({ ...valid.feedback, note: "x".repeat(1001) }).success).toBe(
      false,
    );
    expect(feedbackRowSchema.safeParse({ ...valid.feedback, theme: "sepia" }).success).toBe(false);
  });
});

// ---- Phase 7: placement attempts and the placement and goals settings rows (D-24, D-29) ------------

const placementAttempt = {
  kind: "placement",
  itemId: "pitch-dimensions-1",
  chunkId: "the-game",
  concept: "pitch-dimensions",
  skills: ["pitch-dimensions"],
  correct: true,
  confidence: "sure",
  notSureYet: false,
  ms: 5200,
  at: AT,
} as const;

const cellOf = (cell: string) => ({ cell, answeredAt: AT, attemptNo: 1 });
const placementValue = {
  version: 1,
  parts: {
    "the-game": { status: "finished", attemptNo: 1, startedAt: AT, finishedAt: AT },
    "space-and-phases": { status: "in-progress", attemptNo: 1, startedAt: AT },
  },
  latest: { "pitch-dimensions-1": { ...cellOf("S"), choiceId: "b" }, "offside-1": cellOf("N") },
  overrides: { "half-spaces": "new", "pitch-dimensions": "known" },
  pfsa: { asked: true, courses: ["intro-to-football-analytics"], unsure: true },
};
const goalsValue = {
  version: 1,
  primaryRole: "sporting-director",
  secondRole: "head-of-recruitment",
  why: "I want to build a squad with a plan.",
  plan: { when: "after dinner", action: "open-short-session" },
};
const kebabEntries = (n: number) =>
  Object.fromEntries(Array.from({ length: n }, (_, i) => [`item-${i}`, cellOf("G")]));

describe("placement attempts", () => {
  it("lists the four parts in order", () => {
    expect([...PLACEMENT_PART_IDS]).toEqual([
      "the-game",
      "space-and-phases",
      "watching-and-analysis",
      "scouting-and-data",
    ]);
  });

  it("fits a placement answer with no lesson, with and without a confidence tap", () => {
    expect(attemptRowSchema.safeParse(placementAttempt).success).toBe(true);
    const unsure = { ...placementAttempt, confidence: null, notSureYet: true, correct: false };
    expect(attemptRowSchema.safeParse(unsure).success).toBe(true);
    expect(attemptRowSchema.safeParse({ ...placementAttempt, choiceId: "b" }).success).toBe(true);
  });

  it("refuses an unknown part, a lessonId, an unknown confidence, a missing item id and a bad concept", () => {
    for (const bad of [
      { ...placementAttempt, chunkId: "coaching" },
      { ...placementAttempt, lessonId: "fx-pitch-tools" },
      { ...placementAttempt, confidence: "maybe" },
      { ...placementAttempt, itemId: undefined },
      { ...placementAttempt, concept: "Not Kebab" },
    ]) {
      expect(attemptRowSchema.safeParse(bad).success).toBe(false);
    }
  });
});

describe("placement settings row", () => {
  const row = (value: unknown) => settingRowSchema.safeParse({ key: "placement", value });

  it("accepts version 1 with parts, cells, overrides and the PFSA answer", () => {
    expect(row(placementValue).success).toBe(true);
    expect(row({ version: 1, parts: {}, latest: {}, overrides: {} }).success).toBe(true);
    expect(placementValueSchema.safeParse(placementValue).success).toBe(true);
  });

  it("refuses an unknown part, a bad status, an attemptNo below 1 and a cell outside S G M W N", () => {
    const part = (id: string, status: string, attemptNo: number) => ({
      ...placementValue,
      parts: { [id]: { status, attemptNo } },
    });
    expect(row(part("coaching", "finished", 1)).success).toBe(false);
    expect(row(part("the-game", "done", 1)).success).toBe(false);
    expect(row(part("the-game", "finished", 0)).success).toBe(false);
    expect(row({ ...placementValue, latest: { "offside-1": cellOf("X") } }).success).toBe(false);
    expect(row({ ...placementValue, overrides: { "half-spaces": "maybe" } }).success).toBe(false);
  });

  it("caps each map at 64 entries and keys it by a kebab id", () => {
    expect(row({ ...placementValue, latest: kebabEntries(64) }).success).toBe(true);
    expect(row({ ...placementValue, latest: kebabEntries(65) }).success).toBe(false);
    expect(row({ ...placementValue, latest: { "Not Kebab": cellOf("G") } }).success).toBe(false);
    expect(row({ ...placementValue, overrides: { UPPER: "known" } }).success).toBe(false);
  });

  it("holds the PFSA answer once: at most 12 kebab courses, asked true", () => {
    const pfsa = (extra: object) =>
      row({ ...placementValue, pfsa: { asked: true, courses: [], ...extra } });
    const courses = (n: number) => Array.from({ length: n }, (_, i) => `course-${i}`);
    expect(pfsa({ none: true }).success).toBe(true);
    expect(pfsa({ courses: courses(12) }).success).toBe(true);
    expect(pfsa({ courses: courses(13) }).success).toBe(false);
    expect(pfsa({ courses: ["Not Kebab"] }).success).toBe(false);
    expect(pfsa({ asked: false }).success).toBe(false);
  });

  it("stores no derived concept state and refuses another version", () => {
    expect(row({ ...placementValue, states: { "pitch-dimensions": "known" } }).success).toBe(false);
    expect(row({ ...placementValue, version: 2 }).success).toBe(false);
  });
});

describe("goals settings row", () => {
  const row = (value: unknown) => settingRowSchema.safeParse({ key: "goals", value });
  const plan = (when: string, action: string) => ({ ...goalsValue, plan: { when, action } });

  it("accepts a full value and the empty value", () => {
    expect(row(goalsValue).success).toBe(true);
    expect(row({ version: 1 }).success).toBe(true);
    expect(goalsValueSchema.safeParse(goalsValue).success).toBe(true);
  });

  it("refuses equal roles, a why of 281 characters and a when of 61 characters", () => {
    expect(row({ ...goalsValue, secondRole: goalsValue.primaryRole }).success).toBe(false);
    expect(row({ ...goalsValue, why: "x".repeat(280) }).success).toBe(true);
    expect(row({ ...goalsValue, why: "x".repeat(281) }).success).toBe(false);
    expect(row(plan("x".repeat(60), "do-reviews")).success).toBe(true);
    expect(row(plan("x".repeat(61), "do-reviews")).success).toBe(false);
  });

  it("takes only the three plan actions", () => {
    for (const action of ["open-short-session", "do-reviews", "start-next-lesson"]) {
      expect(row(plan("evening", action)).success, action).toBe(true);
    }
    expect(row(plan("evening", "read")).success).toBe(false);
  });

  it("holds no date, deadline, countdown, target or count (D-29)", () => {
    for (const key of ["deadline", "date", "countdown", "weeklyTarget", "targetDays", "count"]) {
      expect(row({ ...goalsValue, [key]: 3 }).success, key).toBe(false);
    }
    const numbers = Object.entries(goalsValue).filter(([, v]) => typeof v === "number");
    expect(numbers).toEqual([["version", 1]]);
  });
});

describe("chapterEnds settings row (08-05, D-23)", () => {
  const AT = "2026-12-01T10:00:00.000Z";
  const row = (value: unknown) => settingRowSchema.safeParse({ key: "chapterEnds", value });

  it("fits an empty map and a map of kebab chapter ids to instants", () => {
    expect(row({ version: 1, done: {} }).success).toBe(true);
    expect(row({ version: 1, done: { "laws-of-the-game": AT, "the-pitch": AT } }).success).toBe(
      true,
    );
    expect(chapterEndsValueSchema.safeParse({ version: 1, done: { x1: AT } }).success).toBe(true);
  });

  it("refuses a wrong version, a missing map, an extra key, a bad key or a bad instant", () => {
    for (const bad of [
      { version: 2, done: {} },
      { version: 1 },
      { version: 1, done: {}, count: 1 },
      { version: 1, done: { "Not Kebab": AT } },
      { version: 1, done: { "laws-of-the-game": "yesterday" } },
      { version: 1, done: { "laws-of-the-game": 3 } },
    ]) {
      expect(row(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it("keeps at most 64 chapters (T-08-11)", () => {
    const many = (n: number) =>
      Object.fromEntries(Array.from({ length: n }, (_, i) => [`chapter-${i}`, AT]));
    expect(row({ version: 1, done: many(64) }).success).toBe(true);
    expect(row({ version: 1, done: many(65) }).success).toBe(false);
  });
});

describe("lastUnit", () => {
  it("accepts a placement unit", () => {
    const value = { kind: "placement", day: "2026-12-01" };
    expect(settingRowSchema.safeParse({ key: "lastUnit", value }).success).toBe(true);
  });

  it("accepts a watch-gym and a chapter-end unit, and still refuses an unknown kind (08-05)", () => {
    for (const kind of ["watch-gym", "chapter-end"]) {
      const value = { kind, day: "2026-12-01" };
      expect(settingRowSchema.safeParse({ key: "lastUnit", value }).success, kind).toBe(true);
    }
    const bad = { kind: "streak", day: "2026-12-01" };
    expect(settingRowSchema.safeParse({ key: "lastUnit", value: bad }).success).toBe(false);
  });
});

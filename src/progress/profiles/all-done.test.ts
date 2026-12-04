// @vitest-environment node
// The walker profile `all-done` (06-14): every fixture lesson finished, so the Test fixtures block
// earns "Track finished", and the shipped golden lesson `pitch-dimensions` (07-13) and the two
// Track 0 lessons (07-20), the two Chapter 1 law lessons and the Watch Gym intro lesson (08-26) and the
// four Chapter 2 lessons (08-28) finished
// too, so every lesson of the walker build is done and home says
// "Nothing due today". Of the seven fixture
// lock-in questions, four cards are secure (stability above 21
// after repeated correct reviews through the real FSRS adapter on spaced learner days), two are
// still learning and one was never asked. Study days sit in this month, last month and before, and
// the last export was 20 days before the walker clock (2026-12-10), so the calm backup line shows.
// Seed it with `tnk-now=2026-12-10T06:00:00.000Z`. `UPDATE_PROFILES=1` writes
// tests/walker/profiles/all-done.json; a plain run checks the committed file still equals what the
// app would write.
import "../filereader-shim.ts";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { lockInQuestions } from "../../content/lockIn.ts";
import { cardIdOf, skillsOf } from "../answers.ts";
import { applyImport, parseImport } from "../export.ts";
import { answerCard } from "../fsrs.ts";
import { cardState, partCounts } from "../mastery.ts";
import { findStreakKeys, type KeyHit } from "../no-streak.ts";
import {
  type CardRow,
  type LessonProgressRow,
  progressExportSchema,
  type ReviewLogRow,
  type StudyDayRow,
} from "../schema.ts";
import { testStore } from "../testing.ts";
import { buildProfile, writeOrCheckProfile } from "./build.ts";

/** The walker clock this profile is made for. */
const WALKER_NOW = "2026-12-10T06:00:00.000Z";
const LAST_EXPORT_AT = "2026-11-20T06:00:00.000Z";
const FIRST_SECURE_DAY = "2026-09-14";
const LEARNING_DAY = "2026-12-08";
const DAY_MS = 86_400_000;

interface FixtureLesson {
  id: string;
  track: string;
  chapter: string;
  version: number;
  concepts: string[];
  competencies: string[];
  steps: { id: string; stage: LessonProgressRow["stage"] }[];
  quiz: { id: string; type: "choice" | "tap-pitch" | "arrange-shape"; skills?: string[] }[];
}

const LESSON_IDS = ["fx-a-goal-in-ten-actions", "fx-pitch-tools", "fx-pitch-answers"] as const;

const lessonOf = (id: string): FixtureLesson =>
  JSON.parse(readFileSync(`content/_fixtures/${id}/lesson.json`, "utf8")) as FixtureLesson;

/** The seven lock-in items: four become secure, two stay learning, the last is never answered. */
const SECURE: readonly [string, string][] = [
  ["fx-a-goal-in-ten-actions", "q-chain-length"],
  ["fx-a-goal-in-ten-actions", "q-first-pass"],
  ["fx-pitch-tools", "q-pitch-length"],
  ["fx-pitch-answers", "q-tap-penalty-mark"],
];
const LEARNING: readonly [string, string][] = [
  ["fx-pitch-tools", "q-pitch-width"],
  ["fx-pitch-answers", "q-back-four"],
];
const NEVER_ASKED: readonly [string, string] = ["fx-pitch-answers", "q-penalty-depth"];

function identityOf(lessonId: string, itemId: string) {
  const lesson = lessonOf(lessonId);
  const item = lesson.quiz.find((q) => q.id === itemId);
  if (!item) throw new Error(`${lessonId}/${itemId} is not a quiz item`);
  return {
    cardId: cardIdOf(lessonId, itemId),
    lessonId,
    itemId,
    itemType: item.type,
    track: lesson.track,
    chapter: lesson.chapter,
    skills: skillsOf(
      { ...lesson, quiz: [] } as unknown as Parameters<typeof skillsOf>[0],
      item as Parameters<typeof skillsOf>[1],
    ),
  };
}

/** Review once, correct, on learner day `day`. */
function review(existing: CardRow | undefined, lessonId: string, itemId: string, day: string) {
  return answerCard(
    existing,
    identityOf(lessonId, itemId),
    true,
    day,
    new Date(`${day}T09:00:00.000Z`),
  );
}

/** Correct answers on each due day, until stability passes 21 days. Returns every review day. */
async function secureCard(lessonId: string, itemId: string) {
  const logs: Omit<ReviewLogRow, "id">[] = [];
  const days: string[] = [];
  let card: CardRow | undefined;
  let day = FIRST_SECURE_DAY;
  for (let i = 0; i < 12; i += 1) {
    const outcome = await review(card, lessonId, itemId, day);
    card = outcome.card;
    logs.push(outcome.log);
    days.push(day);
    if (card.fsrs.stability > 21) break;
    day = card.dueDay;
  }
  if (!card) throw new Error("no review");
  return { card, logs, days };
}

async function allRows() {
  const cards: CardRow[] = [];
  const logs: Omit<ReviewLogRow, "id">[] = [];
  const reviewDays = new Set<string>();
  for (const [lessonId, itemId] of SECURE) {
    const out = await secureCard(lessonId, itemId);
    cards.push(out.card);
    logs.push(...out.logs);
    for (const day of out.days) reviewDays.add(day);
  }
  for (const [lessonId, itemId] of LEARNING) {
    const out = await review(undefined, lessonId, itemId, LEARNING_DAY);
    cards.push(out.card);
    logs.push(out.log);
    reviewDays.add(LEARNING_DAY);
  }
  return { cards, logs, reviewDays };
}

function lessonRows(): LessonProgressRow[] {
  return LESSON_IDS.map((id, i): LessonProgressRow => {
    const lesson = lessonOf(id);
    const last = lesson.steps[lesson.steps.length - 1];
    if (!last) throw new Error(`${id} has no steps`);
    const day = `2026-09-0${i + 1}`;
    return {
      lessonId: id,
      lessonVersion: lesson.version,
      stepId: last.id,
      stage: last.stage,
      doneStepIds: lesson.steps.map((s) => s.id),
      startedAt: `${day}T09:00:00.000Z`,
      updatedAt: `${day}T09:20:00.000Z`,
      finishedAt: `${day}T09:20:00.000Z`,
    };
  });
}

/**
 * The shipped golden lesson (07-13) and the two shipped Track 0 lessons (07-20), finished on a study
 * day the profile already has; no card.
 */
const GOLDEN_SPEC = "content/tracks/t01-the-game/part-a/pitch-dimensions/lesson.json";
const SHIPPED_SPECS = [
  GOLDEN_SPEC,
  "content/tracks/t00-start-here/part-a/how-the-app-works/lesson.json",
  "content/tracks/t00-start-here/part-a/the-lesson-loop/lesson.json",
  // Shipped with Chapter 1 and the Watch Gym intro lesson (08-26).
  "content/tracks/t01-the-game/part-a/pitch-markings/lesson.json",
  "content/tracks/t01-the-game/part-a/pitch-areas/lesson.json",
  "content/tracks/t04-watch-gym/part-a/one-question-clips/lesson.json",
  // Shipped with Chapter 2, The match and its officials (08-28).
  "content/tracks/t01-the-game/part-a/players-and-substitutions/lesson.json",
  "content/tracks/t01-the-game/part-a/referee-team/lesson.json",
  "content/tracks/t01-the-game/part-a/ball-in-and-out-of-play/lesson.json",
  "content/tracks/t01-the-game/part-a/kick-off-and-dropped-ball/lesson.json",
];
const GOLDEN_DAY = "2026-10-05";

function shippedRows(): LessonProgressRow[] {
  return SHIPPED_SPECS.map((spec): LessonProgressRow => {
    const lesson = JSON.parse(readFileSync(spec, "utf8")) as FixtureLesson;
    const last = lesson.steps[lesson.steps.length - 1];
    if (!last) throw new Error(`${lesson.id} has no steps`);
    return {
      lessonId: lesson.id,
      lessonVersion: lesson.version,
      stepId: last.id,
      stage: last.stage,
      doneStepIds: lesson.steps.map((s) => s.id),
      startedAt: `${GOLDEN_DAY}T09:00:00.000Z`,
      updatedAt: `${GOLDEN_DAY}T09:20:00.000Z`,
      finishedAt: `${GOLDEN_DAY}T09:20:00.000Z`,
    };
  });
}

/** Every key of a value, however deep, as streak-collector hits. */
function keysOf(value: unknown, where: string): KeyHit[] {
  if (Array.isArray(value)) return value.flatMap((v) => keysOf(v, where));
  if (typeof value !== "object" || value === null) return [];
  return Object.entries(value).flatMap(([key, v]) => [{ key, where }, ...keysOf(v, where)]);
}

const studyDay = (day: string, units: number): StudyDayRow => ({
  day,
  units,
  minutes: units * 2,
  lowEnergy: false,
});

describe("walker profile all-done", () => {
  it("holds four secure and two learning cards, finished lessons, study days in several months and an old export", async () => {
    const { cards, logs, reviewDays } = await allRows();
    // Study days: this month (December), last month and earlier, plus every day a card was reviewed.
    const days = new Set<string>([
      ...reviewDays,
      "2026-09-01",
      "2026-09-02",
      "2026-09-03",
      "2026-10-05",
      "2026-11-12",
      "2026-11-13",
      "2026-12-01",
      "2026-12-04",
      "2026-12-09",
    ]);
    const profile = await buildProfile({
      settings: [{ key: "lastExportAt", value: LAST_EXPORT_AT }],
      lessonProgress: [...lessonRows(), ...shippedRows()],
      cards,
      reviewLogs: logs.map((log) => ({ ...log })),
      studyDays: [...days].sort().map((day) => studyDay(day, 3)),
    });
    writeOrCheckProfile("all-done", profile);

    expect(progressExportSchema.safeParse(profile).success).toBe(true);
    const states = cards.map((card) => cardState(card));
    expect(states.filter((s) => s === "secure")).toHaveLength(4);
    expect(states.filter((s) => s === "learning")).toHaveLength(2);
    for (const [lessonId, itemId] of SECURE) {
      const card = cards.find((c) => c.cardId === cardIdOf(lessonId, itemId));
      expect(card?.fsrs.stability, `${lessonId}/${itemId}`).toBeGreaterThan(21);
      // Several spaced reviews, not one: the log holds more than one row for it.
      expect(logs.filter((l) => l.cardId === card?.cardId).length).toBeGreaterThan(1);
    }
    // The question that was never asked has no card.
    expect(cards.some((c) => c.cardId === cardIdOf(...NEVER_ASKED))).toBe(false);
    // Every fixture lesson, the golden lesson and both Track 0 lessons are finished.
    expect(lessonRows().every((row) => row.finishedAt !== undefined)).toBe(true);
    expect(shippedRows().every((row) => row.finishedAt !== undefined)).toBe(true);
    expect(days.has(GOLDEN_DAY)).toBe(true);
    // Study days: at least three in December, at least three before it.
    expect([...days].filter((d) => d.startsWith("2026-12")).length).toBeGreaterThanOrEqual(3);
    expect([...days].filter((d) => d < "2026-12").length).toBeGreaterThanOrEqual(3);
    // The export is 20 days before the walker clock.
    const gap = (Date.parse(WALKER_NOW) - Date.parse(LAST_EXPORT_AT)) / DAY_MS;
    expect(gap).toBe(20);
    expect(findStreakKeys(keysOf(profile.data.data, "all-done profile"))).toEqual([]);
  });

  it("imports through the real path and counts 4 secure, 2 learning of 7 lock-in questions", async () => {
    const text = readFileSync("tests/walker/profiles/all-done.json", "utf8");
    const parsed = await parseImport({ size: text.length, text: async () => text });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const store = await testStore();
    await applyImport(parsed.data, store);
    const cards = await store.cards.toArray();
    const lessons = LESSON_IDS.map((id) => ({
      id,
      lockIn: lockInQuestions(lessonOf(id) as unknown as Parameters<typeof lockInQuestions>[0]),
    }));
    expect(lessons.map((l) => l.lockIn.length)).toEqual([2, 2, 3]);
    expect(partCounts(lessons, cards)).toEqual({ s: 4, l: 2, c: 7 });
    expect((await store.lessonProgress.toArray()).every((r) => r.finishedAt !== undefined)).toBe(
      true,
    );
    expect((await store.settings.get("lastExportAt"))?.value).toBe(LAST_EXPORT_AT);
  });
});

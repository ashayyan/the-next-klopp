// @vitest-environment node
// The walker profiles of the short session (06-16). Seed each with `tnk-now=2026-12-10T06:00:00.000Z`.
//
// `low-lesson`: fx-a-goal-in-ten-actions and fx-pitch-tools are finished and one card of each was
// answered on the learner day 2026-12-10 through the real FSRS adapter, so no card is due that day.
// The shipped golden lesson pitch-dimensions is finished too (07-13, no card), and so are the two
// shipped Track 0 lessons (07-20, no card) and the two shipped Chapter 1 law lessons and the Watch Gym
// intro lesson (08-26, no card) and the four shipped Chapter 2 lessons (08-28, no card), so the one lesson left in the fixtures build is
// fx-pitch-answers (effort low, 5 minutes), and the D-36 order offers that lesson (a card is learned
// too, but the lesson comes first).
//
// `no-session`: all three fixture lessons, the golden lesson, both Track 0 lessons, the two Chapter 1 law lessons, the Watch Gym intro lesson and the four Chapter 2 lessons
// are finished
// and no card was ever made, so nothing is due, no lesson is left and no card is learned: the short session has nothing to
// offer and home hides its button.
//
// `UPDATE_PROFILES=1` writes tests/walker/profiles/<name>.json; a plain run checks the committed
// files still equal what the app would write.
import "../filereader-shim.ts";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cardIdOf, skillsOf } from "../answers.ts";
import { dueToday } from "../dueCards.ts";
import { applyImport, parseImport } from "../export.ts";
import { answerCard } from "../fsrs.ts";
import { type CardRow, type LessonProgressRow, progressExportSchema } from "../schema.ts";
import { sessionContent } from "../session.ts";
import { testStore } from "../testing.ts";
import { buildProfile, writeOrCheckProfile } from "./build.ts";

const DAY = "2026-12-10";
const AT = new Date("2026-12-10T05:00:00.000Z");

interface FixtureLesson {
  id: string;
  track: string;
  chapter: string;
  version: number;
  effort: "low" | "normal";
  durationMin: number;
  steps: { id: string; stage: LessonProgressRow["stage"] }[];
  quiz: { id: string; type: "choice" | "tap-pitch" | "arrange-shape"; skills?: string[] }[];
}

/** The shipped golden lesson (07-13) and the shipped Track 0 lessons (07-20); every other id here is a fixture. */
const GOLDEN = "pitch-dimensions";
const TOUR = "how-the-app-works";
const LOOP = "the-lesson-loop";
/** The two shipped Chapter 1 law lessons and the shipped Watch Gym intro lesson (08-26), no card. */
const MARKINGS = "pitch-markings";
const AREAS = "pitch-areas";
const CLIPS = "one-question-clips";
/** The four shipped Chapter 2 lessons (08-28), no card. */
const PLAYERS = "players-and-substitutions";
const REFEREE = "referee-team";
const BALL = "ball-in-and-out-of-play";
const RESTARTS = "kick-off-and-dropped-ball";
const SHIPPED_SPECS: Record<string, string> = {
  [GOLDEN]: "content/tracks/t01-the-game/part-a/pitch-dimensions/lesson.json",
  [TOUR]: "content/tracks/t00-start-here/part-a/how-the-app-works/lesson.json",
  [LOOP]: "content/tracks/t00-start-here/part-a/the-lesson-loop/lesson.json",
  [MARKINGS]: "content/tracks/t01-the-game/part-a/pitch-markings/lesson.json",
  [AREAS]: "content/tracks/t01-the-game/part-a/pitch-areas/lesson.json",
  [CLIPS]: "content/tracks/t04-watch-gym/part-a/one-question-clips/lesson.json",
  [PLAYERS]: "content/tracks/t01-the-game/part-a/players-and-substitutions/lesson.json",
  [REFEREE]: "content/tracks/t01-the-game/part-a/referee-team/lesson.json",
  [BALL]: "content/tracks/t01-the-game/part-a/ball-in-and-out-of-play/lesson.json",
  [RESTARTS]: "content/tracks/t01-the-game/part-a/kick-off-and-dropped-ball/lesson.json",
};
const SHIPPED = [
  GOLDEN,
  TOUR,
  LOOP,
  MARKINGS,
  AREAS,
  CLIPS,
  PLAYERS,
  REFEREE,
  BALL,
  RESTARTS,
] as const;

const lessonOf = (id: string): FixtureLesson =>
  JSON.parse(
    readFileSync(SHIPPED_SPECS[id] ?? `content/_fixtures/${id}/lesson.json`, "utf8"),
  ) as FixtureLesson;

/** The cards answered on the profile day: one choice item of each finished lesson. */
const ITEMS: readonly [string, string][] = [
  ["fx-a-goal-in-ten-actions", "q-chain-length"],
  ["fx-pitch-tools", "q-pitch-length"],
];

async function answered(lessonId: string, itemId: string): Promise<CardRow> {
  const lesson = lessonOf(lessonId);
  const item = lesson.quiz.find((q) => q.id === itemId);
  if (item?.type !== "choice") throw new Error(`${lessonId}/${itemId} is not a choice item`);
  const outcome = await answerCard(
    undefined,
    {
      cardId: cardIdOf(lessonId, itemId),
      lessonId,
      itemId,
      itemType: "choice",
      track: lesson.track,
      chapter: lesson.chapter,
      skills: skillsOf(
        { ...lesson, quiz: [] } as unknown as Parameters<typeof skillsOf>[0],
        item as Parameters<typeof skillsOf>[1],
      ),
    },
    true,
    DAY,
    AT,
  );
  return outcome.card;
}

function finished(ids: readonly string[]): LessonProgressRow[] {
  return ids.map((id, i): LessonProgressRow => {
    const lesson = lessonOf(id);
    const last = lesson.steps[lesson.steps.length - 1];
    if (!last) throw new Error(`${id} has no steps`);
    // Days 01 to 09, cycling after nine lessons, so every date is valid and before the profile day.
    const day = `2026-12-0${(i % 9) + 1}`;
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

const studyDay = (day: string, units: number) => ({
  day,
  units,
  minutes: units * 2,
  lowEnergy: false,
});

async function importedStore(name: string) {
  const text = readFileSync(`tests/walker/profiles/${name}.json`, "utf8");
  const parsed = await parseImport({ size: text.length, text: async () => text });
  expect(parsed.ok).toBe(true);
  if (!parsed.ok) throw new Error("profile does not parse");
  const store = await testStore();
  await applyImport(parsed.data, store);
  return store;
}

describe("walker profile low-lesson", () => {
  it("holds three finished lessons and two cards that are not due on 2026-12-10", async () => {
    const cards = [];
    for (const [lessonId, itemId] of ITEMS) cards.push(await answered(lessonId, itemId));
    const profile = await buildProfile({
      lessonProgress: finished(["fx-a-goal-in-ten-actions", "fx-pitch-tools", ...SHIPPED]),
      cards,
      studyDays: [studyDay("2026-12-01", 3), studyDay(DAY, 2)],
    });
    writeOrCheckProfile("low-lesson", profile);
    expect(progressExportSchema.safeParse(profile).success).toBe(true);
    expect(dueToday(cards, DAY)).toEqual([]);
    expect(cards.every((card) => card.dueDay > DAY)).toBe(true);
  });

  it("offers fx-pitch-answers (effort low, 5 minutes) as the short session", async () => {
    const store = await importedStore("low-lesson");
    const cards = await store.cards.toArray();
    const spec = lessonOf("fx-pitch-answers");
    expect(spec.effort).toBe("low");
    expect(spec.durationMin).toBeLessThanOrEqual(5);
    const finishedIds = (await store.lessonProgress.toArray()).map((row) => row.lessonId).sort();
    expect(finishedIds).toEqual(["fx-a-goal-in-ten-actions", "fx-pitch-tools", ...SHIPPED].sort());
    expect(
      sessionContent({
        due: dueToday(cards, DAY).map((c) => ({ id: c.cardId, r: 0 })),
        nextLesson: { id: spec.id, effort: spec.effort, durationMin: spec.durationMin },
        learned: cards.filter((c) => c.dueDay > DAY).map((c) => ({ id: c.cardId, r: 0 })),
      }),
    ).toEqual({ kind: "lesson", lessonId: "fx-pitch-answers" });
  });
});

describe("walker profile no-session", () => {
  it("holds every fixture lesson, the golden lesson and both Track 0 lessons finished and no card", async () => {
    const profile = await buildProfile({
      lessonProgress: finished([
        "fx-a-goal-in-ten-actions",
        "fx-pitch-tools",
        "fx-pitch-answers",
        ...SHIPPED,
      ]),
      studyDays: [studyDay("2026-12-01", 3)],
    });
    writeOrCheckProfile("no-session", profile);
    expect(progressExportSchema.safeParse(profile).success).toBe(true);
  });

  it("has nothing to offer: no due card, no lesson left and no learned card", async () => {
    const store = await importedStore("no-session");
    expect(await store.cards.toArray()).toEqual([]);
    expect((await store.lessonProgress.toArray()).every((row) => row.finishedAt)).toBe(true);
    expect(sessionContent({ due: [], nextLesson: null, learned: [] })).toBeNull();
  });
});

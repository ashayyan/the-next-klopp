// @vitest-environment node
// recordAnswer on a real Dexie store over fake-indexeddb: one attempt per answer, one card with its
// first review for a lock-in question, and all of it in one transaction (T-06-29).
import { afterEach, describe, expect, it } from "vitest";
import { type AnswerLesson, type AnswerStep, cardIdOf, recordAnswer, skillsOf } from "./answers.ts";
import { setNowForWalker } from "./clock.ts";
import { attemptRowSchema } from "./schema.ts";
import type { ProgressStore } from "./store.ts";
import { testStore } from "./testing.ts";

const lesson: AnswerLesson = {
  id: "lesson-a",
  version: 2,
  track: "t01-the-game",
  chapter: "part-a",
  concepts: ["offside", "the-line"],
  competencies: ["reading-the-game"],
  quiz: [
    {
      id: "q-lock",
      type: "choice",
      question: "Which?",
      options: [
        { id: "a", label: "A" },
        { id: "b", label: "B" },
      ],
      answer: "a",
      explanation: "Because.",
      skills: ["own-skill"],
    },
    {
      id: "q-plain",
      type: "choice",
      question: "Which?",
      options: [
        { id: "a", label: "A" },
        { id: "b", label: "B" },
      ],
      answer: "a",
      explanation: "Because.",
    },
  ],
};

const lockIn: AnswerStep = {
  id: "lock-in-one",
  stage: "lock-in",
  interaction: { id: "quiz-choice" },
};
const doStep: AnswerStep = { id: "do-one", stage: "do", interaction: { id: "quiz-choice" } };

// 23:30 in Riyadh on 2026-12-10, which is learner day 2026-12-10.
setNowForWalker(new Date("2026-12-10T20:30:00Z"));
afterEach(() => setNowForWalker(new Date("2026-12-10T20:30:00Z")));

/** A store whose card writes fail, to prove nothing else of the answer is kept. */
function failingCards(store: ProgressStore): ProgressStore {
  const cards = {
    ...store.cards,
    put: async (): Promise<string> => {
      throw new Error("disk full");
    },
  };
  return {
    ...store,
    cards,
    transaction: (fn) => store.transaction((tx) => fn({ ...tx, cards })),
  };
}

describe("recordAnswer", () => {
  it("a lock-in quiz answer writes one attempt, one card, one log and one study unit", async () => {
    const store = await testStore();
    const result = await recordAnswer(
      {
        lesson,
        step: lockIn,
        report: { itemId: "q-lock", correct: true, choiceId: "a", ms: 4200 },
      },
      store,
    );
    expect(result).toEqual({ cardCreated: true });

    const attempts = await store.attempts.toArray();
    expect(attempts).toHaveLength(1);
    expect(attemptRowSchema.parse(attempts[0])).toMatchObject({
      kind: "quiz",
      lessonId: "lesson-a",
      lessonVersion: 2,
      stepId: "lock-in-one",
      itemId: "q-lock",
      stage: "lock-in",
      skills: ["own-skill"],
      correct: true,
      choiceId: "a",
      ms: 4200,
    });

    const cards = await store.cards.toArray();
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({
      cardId: "lesson-a/q-lock",
      itemType: "choice",
      modelVersion: "FSRS-6",
      dueDay: "2026-12-13",
    });
    const logs = await store.reviewLogs.toArray();
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({
      cardId: "lesson-a/q-lock",
      modelVersion: "FSRS-6",
      rating: 3,
      learnerDay: "2026-12-10",
    });

    expect(await store.studyDays.toArray()).toEqual([
      { day: "2026-12-10", units: 1, minutes: 0, lowEnergy: false },
    ]);
    expect((await store.settings.get("lastUnit"))?.value).toMatchObject({
      kind: "lesson-screen",
      day: "2026-12-10",
      lessonId: "lesson-a",
      stepId: "lock-in-one",
    });
  });

  it("a wrong lock-in answer is graded Again and due the next day", async () => {
    const store = await testStore();
    await recordAnswer(
      {
        lesson,
        step: lockIn,
        report: { itemId: "q-lock", correct: false, choiceId: "b", ms: 900 },
      },
      store,
    );
    expect((await store.reviewLogs.toArray())[0]?.rating).toBe(1);
    expect((await store.cards.toArray())[0]?.dueDay).toBe("2026-12-11");
  });

  it("a second lock-in answer for the same item writes an attempt only", async () => {
    const store = await testStore();
    const input = {
      lesson,
      step: lockIn,
      report: { itemId: "q-lock", correct: true, choiceId: "a", ms: 1000 },
    };
    await recordAnswer(input, store);
    const before = await store.cards.get(cardIdOf("lesson-a", "q-lock"));
    setNowForWalker(new Date("2026-12-14T09:00:00Z"));
    const again = await recordAnswer(
      { ...input, report: { ...input.report, correct: false, choiceId: "b" } },
      store,
    );
    expect(again).toEqual({ cardCreated: false });
    expect(await store.attempts.count()).toBe(2);
    expect(await store.reviewLogs.count()).toBe(1);
    expect(await store.cards.get(cardIdOf("lesson-a", "q-lock"))).toEqual(before);
  });

  it("a do-stage answer writes an attempt and no card", async () => {
    const store = await testStore();
    const result = await recordAnswer(
      {
        lesson,
        step: doStep,
        report: { itemId: "q-plain", correct: true, choiceId: "a", ms: 800 },
      },
      store,
    );
    expect(result).toEqual({ cardCreated: false });
    expect(await store.attempts.count()).toBe(1);
    expect(await store.cards.count()).toBe(0);
    expect(await store.reviewLogs.count()).toBe(0);
    expect((await store.attempts.toArray())[0]?.stage).toBe("do");
  });

  it("falls back to the lesson's concepts plus competencies when the item has no skills", async () => {
    const store = await testStore();
    await recordAnswer(
      { lesson, step: lockIn, report: { itemId: "q-plain", correct: true, choiceId: "a", ms: 1 } },
      store,
    );
    expect((await store.attempts.toArray())[0]?.skills).toEqual([
      "offside",
      "the-line",
      "reading-the-game",
    ]);
    expect((await store.cards.toArray())[0]?.skills).toEqual([
      "offside",
      "the-line",
      "reading-the-game",
    ]);
    expect(skillsOf(lesson, undefined)).toEqual(["offside", "the-line", "reading-the-game"]);
  });

  it("records a prediction as a predict attempt with its choice and no card", async () => {
    const store = await testStore();
    const predict: AnswerStep = {
      id: "predict-one",
      stage: "predict",
      interaction: { id: "predict-then-reveal" },
    };
    await recordAnswer(
      { lesson, step: predict, report: { correct: false, choiceId: "b", ms: 3000 } },
      store,
    );
    const [row] = await store.attempts.toArray();
    expect(row).toMatchObject({ kind: "predict", choiceId: "b", correct: false, stage: "predict" });
    expect(row && "itemId" in row).toBe(false);
    expect(await store.cards.count()).toBe(0);
  });

  it("records the error in metres and the tap of a pitch answer", async () => {
    const store = await testStore();
    const pitchLesson: AnswerLesson = {
      ...lesson,
      quiz: [
        {
          id: "q-tap",
          type: "tap-pitch",
          question: "Where?",
          answer: { kind: "point", x: 94, y: 34 },
          explanation: "Here.",
        },
      ],
    };
    const step: AnswerStep = { id: "lock-tap", stage: "lock-in", interaction: { id: "tap-pitch" } };
    await recordAnswer(
      {
        lesson: pitchLesson,
        step,
        report: { itemId: "q-tap", correct: false, errorM: 7.4, tap: { x: 80, y: 30 }, ms: 5000 },
      },
      store,
    );
    expect((await store.attempts.toArray())[0]).toMatchObject({
      kind: "tap-pitch",
      errorM: 7.4,
      tap: { x: 80, y: 30 },
    });
    expect((await store.cards.toArray())[0]?.itemType).toBe("tap-pitch");
  });

  it("an interaction that is not an answering one records nothing", async () => {
    const store = await testStore();
    const result = await recordAnswer(
      {
        lesson,
        step: { id: "see", stage: "see", interaction: { id: "scene-playback" } },
        report: { correct: true, ms: 10 },
      },
      store,
    );
    expect(result).toEqual({ cardCreated: false });
    expect(await store.attempts.count()).toBe(0);
  });

  it("keeps nothing when the card write fails (one transaction)", async () => {
    const store = await testStore();
    await expect(
      recordAnswer(
        {
          lesson,
          step: lockIn,
          report: { itemId: "q-lock", correct: true, choiceId: "a", ms: 700 },
        },
        failingCards(store),
      ),
    ).rejects.toThrow("disk full");
    expect(await store.attempts.count()).toBe(0);
    expect(await store.cards.count()).toBe(0);
    expect(await store.reviewLogs.count()).toBe(0);
    expect(await store.studyDays.count()).toBe(0);
    expect(await store.settings.get("lastUnit")).toBeUndefined();
  });
});

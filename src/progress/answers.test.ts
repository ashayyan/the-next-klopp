// @vitest-environment node
// recordAnswer on a real Dexie store over fake-indexeddb: one attempt per answer, one card with its
// first review for a lock-in question, and all of it in one transaction (T-06-29).
import { afterEach, describe, expect, it } from "vitest";
import {
  type AnswerLesson,
  type AnswerStep,
  cardIdOf,
  recordAnswer,
  recordReview,
  skillsOf,
} from "./answers.ts";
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

  it("a lock-in answer to an item with review false writes an attempt and no card (D-13)", async () => {
    const store = await testStore();
    const stays: AnswerLesson = {
      ...lesson,
      quiz: lesson.quiz.map((q) => (q.id === "q-lock" ? { ...q, review: false } : q)),
    };
    const result = await recordAnswer(
      {
        lesson: stays,
        step: lockIn,
        report: { itemId: "q-lock", correct: true, choiceId: "a", ms: 800 },
      },
      store,
    );
    expect(result).toEqual({ cardCreated: false });
    expect(await store.attempts.count()).toBe(1);
    expect(await store.cards.count()).toBe(0);
    expect(await store.reviewLogs.count()).toBe(0);
    // The same answer to an item without the field still writes a card.
    const again = await recordAnswer(
      {
        lesson,
        step: lockIn,
        report: { itemId: "q-lock", correct: true, choiceId: "a", ms: 800 },
      },
      store,
    );
    expect(again).toEqual({ cardCreated: true });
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

describe("recordReview", () => {
  const item = lesson.quiz[0] as (typeof lesson.quiz)[number];

  /** A card first answered Good on 2026-12-01 (due 2026-12-04), read back from the store; the clock then moves to the 10th. */
  async function dueCard(store: ProgressStore) {
    setNowForWalker(new Date("2026-12-01T09:00:00Z"));
    await recordAnswer(
      {
        lesson,
        step: lockIn,
        report: { itemId: "q-lock", correct: true, choiceId: "a", ms: 1000 },
      },
      store,
    );
    setNowForWalker(new Date("2026-12-10T20:30:00Z"));
    const card = await store.cards.get(cardIdOf("lesson-a", "q-lock"));
    if (!card) throw new Error("no card");
    return card;
  }

  it("a correct answer is graded Good and reschedules the card", async () => {
    const store = await testStore();
    const card = await dueCard(store);
    await recordReview(
      { card, item, lesson, correct: true, shown: false, choiceId: "a", ms: 5000 },
      store,
    );
    const logs = await store.reviewLogs.toArray();
    expect(logs).toHaveLength(2);
    expect(logs[1]).toMatchObject({ rating: 3, shown: false, learnerDay: "2026-12-10" });
    const after = await store.cards.get(card.cardId);
    expect(after?.dueDay && after.dueDay > "2026-12-10").toBe(true);
    expect(after?.fsrs.reps).toBe(2);
  });

  it("a wrong answer is graded Again and the card is due the next day", async () => {
    const store = await testStore();
    const card = await dueCard(store);
    await recordReview({ card, item, lesson, correct: false, shown: false, ms: 900 }, store);
    expect((await store.reviewLogs.toArray())[1]?.rating).toBe(1);
    expect((await store.cards.get(card.cardId))?.dueDay).toBe("2026-12-11");
  });

  it("a correct answer after Show the answer is graded Again, and the log says shown", async () => {
    const store = await testStore();
    const card = await dueCard(store);
    await recordReview({ card, item, lesson, correct: true, shown: true, ms: 700 }, store);
    const log = (await store.reviewLogs.toArray())[1];
    expect(log).toMatchObject({ rating: 1, shown: true });
    expect((await store.attempts.toArray()).at(-1)?.correct).toBe(false);
  });

  it("writes an attempt of kind review with the item type, and counts the day", async () => {
    const store = await testStore();
    const card = await dueCard(store);
    await recordReview(
      { card, item, lesson, correct: true, shown: false, choiceId: "a", ms: 5000 },
      store,
    );
    const attempt = attemptRowSchema.parse((await store.attempts.toArray()).at(-1));
    expect(attempt).toMatchObject({
      kind: "review",
      itemType: "choice",
      lessonId: "lesson-a",
      itemId: "q-lock",
      skills: ["own-skill"],
      correct: true,
      choiceId: "a",
      ms: 5000,
    });
    const days = await store.studyDays.toArray();
    expect(days.find((d) => d.day === "2026-12-10")?.units).toBe(1);
    expect((await store.settings.get("lastUnit"))?.value).toMatchObject({
      kind: "review",
      day: "2026-12-10",
    });
  });

  it("adds the card to the answered list of the day's queue", async () => {
    const store = await testStore();
    const card = await dueCard(store);
    await store.settings.put({
      key: "queue",
      value: { day: "2026-12-10", ids: [card.cardId, "other/x"], answered: [] },
    });
    await recordReview({ card, item, lesson, correct: true, shown: false, ms: 1 }, store);
    expect((await store.settings.get("queue"))?.value).toMatchObject({ answered: [card.cardId] });
    expect((await store.settings.get("lastUnit"))?.value).toMatchObject({ count: 1 });
  });

  it("a card reviewed elsewhere meanwhile keeps its schedule; the attempt is still kept", async () => {
    const store = await testStore();
    const card = await dueCard(store);
    const elsewhere = { ...card, fsrs: { ...card.fsrs, lastReviewAt: "2026-12-10T10:00:00.000Z" } };
    await store.cards.put(elsewhere);
    await recordReview({ card, item, lesson, correct: true, shown: false, ms: 1 }, store);
    expect(await store.cards.get(card.cardId)).toEqual(elsewhere);
    expect(await store.reviewLogs.count()).toBe(1);
    expect(await store.attempts.count()).toBe(2);
  });

  it("is all or nothing when the card write fails", async () => {
    const store = await testStore();
    const card = await dueCard(store);
    const before = { attempts: await store.attempts.count(), logs: await store.reviewLogs.count() };
    await expect(
      recordReview({ card, item, lesson, correct: true, shown: false, ms: 1 }, failingCards(store)),
    ).rejects.toThrow("disk full");
    expect(await store.attempts.count()).toBe(before.attempts);
    expect(await store.reviewLogs.count()).toBe(before.logs);
  });
});

describe("offside-line judge answers", () => {
  it("an offside-line judge answer is a quiz answer and creates its lock-in card", async () => {
    const store = await testStore();
    const step: AnswerStep = { id: "judge", stage: "lock-in", interaction: { id: "offside-line" } };
    const result = await recordAnswer(
      { lesson, step, report: { itemId: "q-lock", correct: true, choiceId: "a", ms: 1000 } },
      store,
    );
    expect(result).toEqual({ cardCreated: true });
    expect((await store.attempts.toArray()).at(-1)).toMatchObject({
      kind: "quiz",
      itemId: "q-lock",
    });
    expect(await store.cards.get("lesson-a/q-lock")).toMatchObject({ itemType: "choice" });
  });
});

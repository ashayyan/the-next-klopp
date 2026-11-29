// @vitest-environment node
// PROG-03 list rows (06-17): finished, in progress or nothing, and the secure count of a lesson that
// has review cards. A lesson that was not started adds nothing to its row.
import { describe, expect, it } from "vitest";
import {
  emptyListProgress,
  finishedSet,
  type ListProgress,
  lessonRowProgress,
  readListProgress,
} from "./listProgress.ts";
import type { CardRow, LessonProgressRow } from "./schema.ts";
import { testStore } from "./testing.ts";

const card = (lessonId: string, itemId: string, stability: number): CardRow => ({
  cardId: `${lessonId}/${itemId}`,
  lessonId,
  itemId,
  itemType: "choice",
  track: "t01-the-game",
  chapter: "part-a",
  skills: [],
  modelVersion: "FSRS-6",
  dueDay: "2026-12-20",
  fsrs: {
    stability,
    difficulty: 5,
    state: 2,
    scheduleStatus: "review",
    dueAt: "2026-12-20T12:00:00.000Z",
    lastReviewAt: "2026-12-10T12:00:00.000Z",
    reps: 3,
    lapses: 0,
    scheduledDays: 10,
    learningStep: 0,
  },
});

const saved = (lessonId: string, finishedAt?: string): LessonProgressRow => ({
  lessonId,
  lessonVersion: 1,
  stepId: "hook",
  stage: "hook",
  doneStepIds: [],
  startedAt: "2026-12-01T09:00:00.000Z",
  updatedAt: "2026-12-01T09:10:00.000Z",
  ...(finishedAt ? { finishedAt } : {}),
});

const lesson = { id: "lesson-a", lockIn: ["q1", "q2", "q3"] };
const progress = (over: Partial<ListProgress> = {}): ListProgress => ({
  ...emptyListProgress(),
  ...over,
});

describe("lessonRowProgress", () => {
  it("is none for a lesson that was not started, even when cards exist", () => {
    expect(lessonRowProgress(lesson, progress())).toEqual({ status: "none" });
    expect(lessonRowProgress(lesson, progress({ cards: [card("lesson-a", "q1", 40)] }))).toEqual({
      status: "none",
    });
  });

  it("is in progress for a started lesson and finished for one with finishedAt", () => {
    expect(
      lessonRowProgress(lesson, progress({ lessonProgress: [saved("lesson-a")] })).status,
    ).toBe("in-progress");
    expect(
      lessonRowProgress(
        lesson,
        progress({ lessonProgress: [saved("lesson-a", "2026-12-02T09:00:00.000Z")] }),
      ).status,
    ).toBe("finished");
  });

  it("gives the secure count over the lesson's lock-in questions when it has review cards", () => {
    const row = lessonRowProgress(
      lesson,
      progress({
        lessonProgress: [saved("lesson-a", "2026-12-02T09:00:00.000Z")],
        cards: [
          card("lesson-a", "q1", 40),
          card("lesson-a", "q2", 3),
          card("lesson-a", "retired", 90),
          card("lesson-b", "q1", 90),
        ],
      }),
    );
    expect(row).toEqual({ status: "finished", counts: { s: 1, c: 3 } });
  });

  it("gives no counts to a lesson without review cards or without lock-in questions", () => {
    const started = progress({ lessonProgress: [saved("lesson-a", "2026-12-02T09:00:00.000Z")] });
    expect(lessonRowProgress(lesson, started)).toEqual({ status: "finished" });
    expect(
      lessonRowProgress(
        { id: "lesson-a", lockIn: [] },
        { ...started, cards: [card("lesson-a", "q1", 40)] },
      ),
    ).toEqual({ status: "finished" });
  });

  it("shows 0 of c for a finished lesson whose cards are all still learning", () => {
    expect(
      lessonRowProgress(
        lesson,
        progress({
          lessonProgress: [saved("lesson-a", "2026-12-02T09:00:00.000Z")],
          cards: [card("lesson-a", "q1", 2)],
        }),
      ).counts,
    ).toEqual({ s: 0, c: 3 });
  });
});

describe("finishedSet and readListProgress", () => {
  it("collects the finished ids", () => {
    const set = finishedSet(
      progress({ lessonProgress: [saved("a", "2026-12-02T09:00:00.000Z"), saved("b")] }),
    );
    expect([...set]).toEqual(["a"]);
  });

  it("reads rows and well-formed badge rows from the store, and nothing else", async () => {
    const store = await testStore();
    await store.lessonProgress.put(saved("lesson-a"));
    await store.cards.put(card("lesson-a", "q1", 30));
    await store.settings.put({
      key: "badge:t00-start-here",
      value: { earnedAt: "2026-12-02T09:00:00.000Z", lessonIds: ["lesson-a"] },
    });
    await store.settings.put({ key: "focus", value: true });
    const read = await readListProgress(store);
    expect(read.lessonProgress).toHaveLength(1);
    expect(read.cards).toHaveLength(1);
    expect(read.badges.map((b) => b.key)).toEqual(["badge:t00-start-here"]);
  });

  it("reads an unreadable store as empty", async () => {
    const blocked = { toArray: () => Promise.reject(new Error("blocked")) };
    const broken = { lessonProgress: blocked, cards: blocked, settings: blocked } as never;
    expect(await readListProgress(broken)).toEqual(emptyListProgress());
  });
});

// @vitest-environment node
// homeAction (06-15, D-50): one primary action chosen from real progress, in a fixed order.
import { describe, expect, it } from "vitest";
import {
  finishedIds,
  type HomeActionInput,
  type HomeLesson,
  homeAction,
  latestUnfinished,
  reviewMinutes,
  type SavedLesson,
} from "./homeAction.ts";

const steps = [
  { id: "hook", stage: "hook" as const },
  { id: "see", stage: "see" as const },
  { id: "predict", stage: "predict" as const },
  { id: "reveal", stage: "reveal" as const },
];

const lesson = (id: string, over: Partial<HomeLesson> = {}): HomeLesson => ({
  id,
  title: `Lesson ${id}`,
  track: "t00-start-here",
  chapter: "part-a",
  concepts: [],
  prerequisites: [],
  durationMin: 8,
  status: "shipped",
  fixture: false,
  steps,
  ...over,
});

const row = (lessonId: string, over: Partial<SavedLesson> = {}): SavedLesson => ({
  lessonId,
  stepId: "see",
  stage: "see",
  updatedAt: "2026-12-01T09:00:00.000Z",
  ...over,
});

const done = { finishedAt: "2026-12-01T10:00:00.000Z" };

function input(over: Partial<HomeActionInput<HomeLesson>> = {}): HomeActionInput<HomeLesson> {
  return {
    lessons: [lesson("a"), lesson("b", { prerequisites: ["a"] })],
    order: ["a", "b"],
    progress: [],
    due: 0,
    ...over,
  };
}

describe("homeAction", () => {
  it("resumes the unfinished lesson over reviews and the next lesson", () => {
    const out = homeAction(input({ progress: [row("a")], due: 6 }));
    expect(out).toMatchObject({
      kind: "resume",
      stepIndex: 1,
      total: 4,
      railLabel: "See it",
      minutesLeft: 6,
    });
    expect(out.kind === "resume" && out.lesson.id).toBe("a");
  });

  it("resumes the most recently touched lesson when two are unfinished", () => {
    const out = homeAction(
      input({
        progress: [
          row("a", { updatedAt: "2026-12-01T09:00:00.000Z" }),
          row("b", { updatedAt: "2026-12-02T09:00:00.000Z" }),
        ],
      }),
    );
    expect(out.kind === "resume" && out.lesson.id).toBe("b");
  });

  it("ignores a saved row of a lesson this build does not have", () => {
    expect(homeAction(input({ progress: [row("gone")] })).kind).toBe("next");
  });

  it("opens a changed lesson at the first screen of the saved stage", () => {
    const out = homeAction(
      input({ progress: [row("a", { stepId: "removed", stage: "predict" })] }),
    );
    expect(out).toMatchObject({ kind: "resume", stepIndex: 2, railLabel: "Predict" });
  });

  it("offers today's reviews when cards are due and nothing is unfinished", () => {
    expect(homeAction(input({ due: 4 }))).toEqual({ kind: "reviews", n: 4, minutes: 2 });
    expect(homeAction(input({ due: 1 }))).toEqual({ kind: "reviews", n: 1, minutes: 1 });
    expect(homeAction(input({ due: 13 }))).toEqual({ kind: "reviews", n: 13, minutes: 5 });
  });

  it("offers the next lesson whose prerequisites are finished", () => {
    const first = homeAction(input());
    expect(first.kind === "next" && first.lesson.id).toBe("a");
    const second = homeAction(input({ progress: [row("a", done)] }));
    expect(second.kind === "next" && second.lesson.id).toBe("b");
  });

  it("is all-done only when nothing is due and every lesson is finished", () => {
    const all = [row("a", done), row("b", done)];
    expect(homeAction(input({ progress: all })).kind).toBe("all-done");
    expect(homeAction(input({ progress: all, due: 2 })).kind).toBe("reviews");
  });

  it("is empty when the build has no lesson to offer", () => {
    expect(homeAction(input({ lessons: [], order: [] })).kind).toBe("empty");
    expect(
      homeAction(input({ lessons: [lesson("a", { status: "draft" })], order: ["a"] })).kind,
    ).toBe("empty");
  });

  it("points at the tracks when lessons exist but none can start", () => {
    const blocked = [lesson("b", { prerequisites: ["a"] })];
    expect(homeAction(input({ lessons: blocked, order: ["b"] })).kind).toBe("browse");
  });

  it("falls back to the first unfinished fixture lesson in a fixtures build", () => {
    const fixtures = [
      lesson("fx-1", { fixture: true, status: "draft" }),
      lesson("fx-2", { fixture: true }),
    ];
    const base = { lessons: fixtures, order: ["fx-1", "fx-2"] };
    const first = homeAction(input(base));
    expect(first.kind === "next" && first.lesson.id).toBe("fx-1");
    const second = homeAction(input({ ...base, progress: [row("fx-1", done)] }));
    expect(second.kind === "next" && second.lesson.id).toBe("fx-2");
    const all = [row("fx-1", done), row("fx-2", done)];
    expect(homeAction(input({ ...base, progress: all })).kind).toBe("all-done");
  });

  it("does not use the fixture fallback when a shipped lesson qualifies", () => {
    const mixed = [lesson("fx-1", { fixture: true }), lesson("a")];
    const out = homeAction(input({ lessons: mixed, order: ["fx-1", "a"] }));
    expect(out.kind === "next" && out.lesson.id).toBe("a");
  });
});

describe("home action helpers", () => {
  it("rounds review minutes up from 20 seconds a card", () => {
    expect([0, 1, 3, 4, 9, 10].map(reviewMinutes)).toEqual([0, 1, 1, 2, 3, 4]);
  });

  it("lists finished ids and picks the latest unfinished row", () => {
    const rows = [row("a", done), row("b")];
    expect([...finishedIds(rows)]).toEqual(["a"]);
    expect(latestUnfinished([lesson("a"), lesson("b")], rows)?.lesson.id).toBe("b");
    expect(latestUnfinished([lesson("a")], [row("a", done)])).toBeNull();
  });
});

describe("homeAction: Find your starting point, once (07-18, D-37)", () => {
  const TOUR = "tour";
  const base = (over: Partial<HomeActionInput<HomeLesson>> = {}) =>
    input({
      lessons: [
        lesson(TOUR),
        lesson("loop", { prerequisites: [TOUR] }),
        lesson("pitch", { track: "t01-the-game" }),
      ],
      order: [TOUR, "loop", "pitch"],
      tourId: TOUR,
      placementStarted: false,
      ...over,
    });

  it("a fresh profile gets the tour as next, not placement (the tour is not finished)", () => {
    const out = homeAction(base());
    expect(out.kind === "next" && out.lesson.id).toBe(TOUR);
  });

  it("the tour finished and placement untouched gives the placement case", () => {
    expect(homeAction(base({ progress: [row(TOUR, done)] }))).toEqual({ kind: "placement" });
  });

  it("a part opened gives next again", () => {
    const out = homeAction(base({ progress: [row(TOUR, done)], placementStarted: true }));
    expect(out.kind === "next" && out.lesson.id).toBe("loop");
  });

  it("the loop lesson finished gives next again, with placement still untouched", () => {
    const out = homeAction(base({ progress: [row(TOUR, done), row("loop", done)] }));
    expect(out.kind === "next" && out.lesson.id).toBe("pitch");
  });

  it("an unfinished lesson still resumes first, and due reviews still come before placement", () => {
    const finishedTour = row(TOUR, done);
    expect(homeAction(base({ progress: [finishedTour, row("loop")] })).kind).toBe("resume");
    expect(homeAction(base({ progress: [finishedTour], due: 3 })).kind).toBe("reviews");
  });

  it("without a tour id or without the placement flag the Phase 6 order holds", () => {
    const progress = [row(TOUR, done)];
    expect(homeAction(base({ progress, tourId: null })).kind).toBe("next");
    const { placementStarted: _drop, ...rest } = base({ progress });
    expect(homeAction(rest).kind).toBe("next");
  });
});

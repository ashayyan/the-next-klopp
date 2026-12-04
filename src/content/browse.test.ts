import { describe, expect, it } from "vitest";
import { buildTrackBlocks } from "../routes/progress/blocks.ts";
import {
  activityLine,
  chapterLessons,
  formatLongDate,
  isNewLesson,
  newestFirst,
  partHasMoreToCome,
  studyLessons,
  TRACK_ZERO,
  track0Rows,
  trackLessonCount,
} from "./browse.ts";

const lesson = (id: string, extra: object = {}) => ({
  id,
  title: id,
  track: "t00-start-here",
  chapter: "part-a",
  durationMin: 5,
  status: "shipped",
  fixture: false,
  ...extra,
});

describe("browse helpers", () => {
  it("leaves fixtures out of every count", () => {
    const all = [lesson("a"), lesson("fx", { fixture: true })];
    expect(studyLessons(all).map((l) => l.id)).toEqual(["a"]);
    expect(trackLessonCount(all, "t00-start-here")).toBe(1);
  });

  it("sorts a part in study order and puts unknown ids last", () => {
    const rows = chapterLessons(
      [lesson("b"), lesson("c"), lesson("a")],
      ["a", "b"],
      "t00-start-here",
      "part-a",
    );
    expect(rows.map((l) => l.id)).toEqual(["a", "b", "c"]);
  });

  it("marks a lesson new for 14 days after its entry, inclusive", () => {
    const wn = (date: string) => ({ entries: [{ date, lessonIds: ["a"] }] });
    expect(isNewLesson("a", wn("2026-11-28"), "2026-11-28")).toBe(true);
    expect(isNewLesson("a", wn("2026-11-14"), "2026-11-28")).toBe(true);
    expect(isNewLesson("a", wn("2026-11-13"), "2026-11-28")).toBe(false);
    expect(isNewLesson("b", wn("2026-11-28"), "2026-11-28")).toBe(false);
    expect(isNewLesson("a", wn("2026-12-01"), "2026-11-28")).toBe(true);
  });

  it("counts days across a month and year boundary", () => {
    const wn = { entries: [{ date: "2026-12-25", lessonIds: ["a"] }] };
    expect(isNewLesson("a", wn, "2027-01-08")).toBe(true);
    expect(isNewLesson("a", wn, "2027-01-09")).toBe(false);
  });
});

describe("partHasMoreToCome (IN-11)", () => {
  it("compares the concepts the lessons cover, not the number of lessons", () => {
    const part = { conceptCount: 3 };
    expect(partHasMoreToCome(part, [{ concepts: ["a", "b", "c"] }])).toBe(false);
    expect(partHasMoreToCome(part, [{ concepts: ["a", "b"] }, { concepts: ["b"] }])).toBe(true);
    expect(partHasMoreToCome(part, [{ concepts: ["a"] }, { concepts: ["b", "c"] }])).toBe(false);
    expect(partHasMoreToCome({ conceptCount: 0 }, [])).toBe(false);
  });
});

describe("What's new helpers", () => {
  it("writes a date as day month year", () => {
    expect(formatLongDate("2026-11-28")).toBe("28 November 2026");
    expect(formatLongDate("2027-01-05")).toBe("5 January 2027");
  });

  it("sorts newest first and keeps file order for the same date", () => {
    const rows = [
      { date: "2026-11-01", id: "a" },
      { date: "2026-11-28", id: "b" },
      { date: "2026-11-28", id: "c" },
    ];
    expect(newestFirst(rows).map((r) => r.id)).toEqual(["b", "c", "a"]);
  });
});

describe("Track 0 rows (07-16, D-36)", () => {
  const ORDER = [
    "how-the-app-works",
    "personal-goals-page",
    "placement-diagnostic",
    "role-map",
    "the-lesson-loop",
  ];
  const act = (id: string, concept: string, extra: object = {}) => ({
    id,
    title: id,
    route: "/goals",
    concept,
    ...extra,
  });
  const activities = [
    act("placement", "placement-diagnostic", { durationMin: 12 }),
    act("goals", "personal-goals-page"),
    act("role-map", "role-map"),
  ];
  const tour = { ...lesson("how-the-app-works"), concepts: ["how-the-app-works"] };
  const loop = { ...lesson("the-lesson-loop"), concepts: ["the-lesson-loop"] };
  const id = (row: ReturnType<typeof track0Rows>[number]) =>
    row.kind === "lesson" ? row.lesson.id : row.activity.id;

  it("lists two lessons and three activities in concept-map order, whatever the input order", () => {
    const rows = track0Rows([loop, tour], [...activities].reverse(), ORDER);
    expect(rows.map(id)).toEqual([
      "how-the-app-works",
      "goals",
      "placement",
      "role-map",
      "the-lesson-loop",
    ]);
    expect(rows.map((r) => r.kind)).toEqual([
      "lesson",
      "activity",
      "activity",
      "activity",
      "lesson",
    ]);
  });

  it("is empty before any Track 0 lesson is in the build, so the coming-next panel stays", () => {
    expect(track0Rows([], activities, ORDER)).toEqual([]);
    expect(
      track0Rows([{ ...lesson("x", { track: "t01-the-game" }), concepts: [] }], activities, ORDER),
    ).toEqual([]);
    expect(track0Rows([{ ...tour, fixture: true }], activities, ORDER)).toEqual([]);
  });

  it("puts a lesson before an activity at the same place and unknown concepts last", () => {
    const same = { ...lesson("same"), concepts: ["role-map"] };
    const rows = track0Rows([same], [act("role-map", "role-map"), act("odd", "no-such")], ORDER);
    expect(rows.map(id)).toEqual(["same", "role-map", "odd"]);
  });

  it("keeps the lessons alone when the build has no activities", () => {
    expect(track0Rows([loop, tour], [], ORDER).map(id)).toEqual([
      "how-the-app-works",
      "the-lesson-loop",
    ]);
  });

  it("lists the same lessons as /progress, in the same order, for Track 0", () => {
    const track = {
      id: TRACK_ZERO,
      number: 0,
      title: "Start here",
      parts: [{ letter: "A", chapter: "part-a", conceptCount: 12 }],
    };
    const lessons = [loop, tour, { ...lesson("fx-one"), concepts: [], fixture: true }];
    const order = ["how-the-app-works", "the-lesson-loop"];
    const onTrackPage = track0Rows(lessons, activities, ORDER).flatMap((r) =>
      r.kind === "lesson" ? [r.lesson.id] : [],
    );
    const onProgress = track.parts.flatMap((p) =>
      chapterLessons(lessons, order, track.id, p.chapter).map((l) => l.id),
    );
    expect(onTrackPage).toEqual(onProgress);
    // /progress builds its block from the same lessons: one block for the track, with Part A.
    const blocks = buildTrackBlocks({
      lessons: lessons.map((l) => ({ ...l, steps: [], quiz: [] })),
      curriculum: { tracks: [track] },
      order,
      finished: new Set(),
      cards: [],
      badges: [],
      at: new Date("2026-12-01T00:00:00Z"),
    });
    expect(blocks.filter((b) => !b.fixtures).map((b) => b.id)).toEqual([TRACK_ZERO]);
    expect(blocks.find((b) => b.id === TRACK_ZERO)?.parts.map((p) => p.chapter)).toEqual([
      "part-a",
    ]);
  });

  it("never counts an activity toward the track's lessons", () => {
    expect(trackLessonCount([tour, loop], TRACK_ZERO)).toBe(2);
    expect(trackLessonCount([], TRACK_ZERO)).toBe(0);
  });

  it("words line 2 of an activity row from the UI-SPEC", () => {
    expect(activityLine({ id: "placement", durationMin: 12 })).toBe(
      "Activity, 4 parts of about 3 min.",
    );
    expect(activityLine({ id: "goals" })).toBe("Activity.");
    expect(activityLine({ id: "watch-gym" })).toBe("Activity, one clip at a time.");
    expect(activityLine({ id: "other", durationMin: 5 })).toBe("Activity, about 5 min.");
  });
});

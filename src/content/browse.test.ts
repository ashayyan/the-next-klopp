import { describe, expect, it } from "vitest";
import {
  chapterLessons,
  formatLongDate,
  isNewLesson,
  newestFirst,
  partHasMoreToCome,
  studyLessons,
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

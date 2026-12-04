// Chapters ahead of the learner in the build (FEED-02): the count and the line.
import { describe, expect, it } from "vitest";
import { aheadLine, chaptersAhead } from "./ahead.ts";

describe("chaptersAhead", () => {
  const ids = ["the-pitch", "the-match-and-its-officials"];

  it("counts every chapter for a learner with none finished", () => {
    expect(chaptersAhead(ids, {})).toBe(2);
  });

  it("does not count a finished chapter, and ignores a chapter the build does not have", () => {
    expect(chaptersAhead(ids, { "the-pitch": "2026-12-01T10:00:00.000Z", other: "x" })).toBe(1);
  });

  it("is 0 when every chapter of the build is finished", () => {
    const done = Object.fromEntries(ids.map((id) => [id, "2026-12-01T10:00:00.000Z"]));
    expect(chaptersAhead(ids, done)).toBe(0);
  });

  it("is 0 for a build with no chapters", () => {
    expect(chaptersAhead([], {})).toBe(0);
  });
});

describe("aheadLine", () => {
  it("shows nothing until progress is read", () => {
    expect(aheadLine(null)).toBeNull();
  });

  it("says everything is finished for 0 and uses the singular for 1", () => {
    expect(aheadLine(0)).toBe("You have finished every chapter in this build.");
    expect(aheadLine(1)).toBe("1 chapter is ready for you in this build.");
    expect(aheadLine(3)).toBe("3 chapters are ready for you in this build.");
  });
});

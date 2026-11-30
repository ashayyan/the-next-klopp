// @vitest-environment node
// The Watch Gym list rules (08-13): the entry link, the intro-lesson line, the row line.
import { describe, expect, it } from "vitest";
import { clipSeconds, INTRO_LESSON_ID, oneClipHref, rowLine, showIntroLine } from "./list.ts";

describe("oneClipHref", () => {
  it("opens the mission as the low-energy entry", () => {
    expect(oneClipHref("fx-wg-tap")).toBe("/watch-gym/fx-wg-tap?low=1");
  });
});

describe("showIntroLine", () => {
  it("shows while the intro lesson is in the build and not finished", () => {
    expect(showIntroLine(["a", INTRO_LESSON_ID], new Set())).toBe(true);
    expect(showIntroLine(["a", INTRO_LESSON_ID], new Set(["a"]))).toBe(true);
  });

  it("hides once that lesson is finished", () => {
    expect(showIntroLine(["a", INTRO_LESSON_ID], new Set([INTRO_LESSON_ID]))).toBe(false);
  });

  it("hides when the build leaves the lesson out (nowhere to link)", () => {
    expect(showIntroLine(["a", "b"], new Set())).toBe(false);
  });
});

describe("rowLine", () => {
  it("is the scoreline, the seconds and the chapter title", () => {
    expect(
      rowLine({
        scoreline: "Manchester City 5–0 Liverpool",
        seconds: 10,
        chapterTitle: "The pitch",
      }),
    ).toBe("Manchester City 5–0 Liverpool. About 10 s. The pitch");
  });

  it("leaves out a part that is not known", () => {
    expect(rowLine({ scoreline: "Manchester City 5–0 Liverpool", seconds: 19 })).toBe(
      "Manchester City 5–0 Liverpool. About 19 s.",
    );
    expect(rowLine({})).toBe("");
  });
});

describe("clipSeconds", () => {
  it("rounds the window to whole seconds, at least one", () => {
    expect(clipSeconds([8.5, 18.97])).toBe(10);
    expect(clipSeconds([0, 12])).toBe(12);
    expect(clipSeconds([1, 1.2])).toBe(1);
  });
});

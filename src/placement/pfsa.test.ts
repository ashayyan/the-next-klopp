import { describe, expect, it } from "vitest";
import {
  EMPTY_SELECTION,
  fromAnswer,
  isEmpty,
  lines,
  NONE_ID,
  NOT_SURE_ID,
  type PfsaCourseLike,
  SKIPPED_ANSWER,
  selectedNames,
  toAnswer,
  toggle,
} from "./pfsa.ts";

const COURSES: PfsaCourseLike[] = [
  {
    id: "level-2-talent-identification",
    name: "Level 2 Talent Identification",
    track: "t21-scouting-1",
  },
  {
    id: "level-2-opposition-analysis",
    name: "Level 2 Opposition Analysis",
    track: "t13-performance-analysis",
  },
  { id: "level-2-data-analysis", name: "Level 2 Data Analysis", track: "t15-football-data" },
  { id: "level-3-advanced-reporting", name: "Level 3 Advanced Reporting", track: "t21-scouting-1" },
  { id: "no-track-course", name: "A course with no later track" },
];
const TITLES: Record<string, string> = {
  "t13-performance-analysis": "Performance Analysis",
  "t15-football-data": "Football data",
  "t21-scouting-1": "Scouting I: the scout’s eye",
};
const title = (id: string) => TITLES[id];

describe("toggle (D-26 exclusivity)", () => {
  it("ticking None clears the courses and Not sure", () => {
    const start = toggle(EMPTY_SELECTION, "level-2-data-analysis");
    expect(toggle(start, NONE_ID)).toEqual({ courses: [], none: true, unsure: false });
    const unsure = toggle(EMPTY_SELECTION, NOT_SURE_ID);
    expect(toggle(unsure, NONE_ID)).toEqual({ courses: [], none: true, unsure: false });
  });

  it("ticking Not sure clears the courses and None", () => {
    const start = toggle(EMPTY_SELECTION, "level-2-data-analysis");
    expect(toggle(start, NOT_SURE_ID)).toEqual({ courses: [], none: false, unsure: true });
    expect(toggle(toggle(EMPTY_SELECTION, NONE_ID), NOT_SURE_ID)).toEqual({
      courses: [],
      none: false,
      unsure: true,
    });
  });

  it("ticking a course clears None and Not sure, and courses add up", () => {
    const none = toggle(EMPTY_SELECTION, NONE_ID);
    expect(toggle(none, "a")).toEqual({ courses: ["a"], none: false, unsure: false });
    const unsure = toggle(EMPTY_SELECTION, NOT_SURE_ID);
    expect(toggle(unsure, "a")).toEqual({ courses: ["a"], none: false, unsure: false });
    expect(toggle(toggle(EMPTY_SELECTION, "a"), "b").courses).toEqual(["a", "b"]);
  });

  it("unticking a ticked box clears just that box", () => {
    expect(toggle(toggle(EMPTY_SELECTION, "a"), "a")).toEqual(EMPTY_SELECTION);
    expect(toggle(toggle(EMPTY_SELECTION, NONE_ID), NONE_ID)).toEqual(EMPTY_SELECTION);
    expect(toggle(toggle(EMPTY_SELECTION, NOT_SURE_ID), NOT_SURE_ID)).toEqual(EMPTY_SELECTION);
    expect(toggle(toggle(toggle(EMPTY_SELECTION, "a"), "b"), "a").courses).toEqual(["b"]);
  });

  it("the ticked names list courses first, then None or Not sure", () => {
    expect(selectedNames(toggle(toggle(EMPTY_SELECTION, "a"), "b"))).toEqual(["a", "b"]);
    expect(selectedNames(toggle(EMPTY_SELECTION, NONE_ID))).toEqual([NONE_ID]);
  });
});

describe("toAnswer and fromAnswer", () => {
  it("an empty selection stores nothing; any other becomes an asked answer", () => {
    expect(isEmpty(EMPTY_SELECTION)).toBe(true);
    expect(toAnswer(EMPTY_SELECTION)).toBeNull();
    expect(toAnswer(toggle(EMPTY_SELECTION, "a"))).toEqual({ asked: true, courses: ["a"] });
    expect(toAnswer(toggle(EMPTY_SELECTION, NONE_ID))).toEqual({
      asked: true,
      courses: [],
      none: true,
    });
    expect(toAnswer(toggle(EMPTY_SELECTION, NOT_SURE_ID))).toEqual({
      asked: true,
      courses: [],
      unsure: true,
    });
  });

  it("a stored answer shows only the courses the build knows (T-07-17)", () => {
    const selection = fromAnswer(
      { asked: true, courses: ["level-2-data-analysis", "forged-id"] },
      COURSES,
    );
    expect(selection.courses).toEqual(["level-2-data-analysis"]);
    expect(fromAnswer(undefined, COURSES)).toEqual(EMPTY_SELECTION);
    expect(fromAnswer({ asked: true, courses: [], none: true }, COURSES).none).toBe(true);
  });
});

describe("lines", () => {
  it("gives one line per matched track, in track order, naming that track's courses", () => {
    const out = lines(
      {
        asked: true,
        courses: [
          "level-3-advanced-reporting",
          "level-2-opposition-analysis",
          "level-2-talent-identification",
        ],
      },
      COURSES,
      title,
    );
    expect(out).toEqual([
      "PFSA: Level 2 Opposition Analysis. Performance Analysis starts with a quick check.",
      "PFSA: Level 2 Talent Identification, Level 3 Advanced Reporting. Scouting I: the scout’s eye starts with a quick check.",
    ]);
  });

  it("shows at most three lines", () => {
    const many: PfsaCourseLike[] = ["t10", "t11", "t12", "t13", "t14"].map((t) => ({
      id: `c-${t}`,
      name: `Course ${t}`,
      track: t,
    }));
    const out = lines({ asked: true, courses: many.map((c) => c.id) }, many, (t) => `Track ${t}`);
    expect(out).toHaveLength(3);
    expect(out[0]).toContain("Track t10");
  });

  it("gives no line for None, Not sure, a skip, no answer, unknown ids or a course with no track", () => {
    expect(lines({ asked: true, courses: [], none: true }, COURSES, title)).toEqual([]);
    expect(lines({ asked: true, courses: [], unsure: true }, COURSES, title)).toEqual([]);
    expect(lines(SKIPPED_ANSWER, COURSES, title)).toEqual([]);
    expect(lines(undefined, COURSES, title)).toEqual([]);
    expect(lines({ asked: true, courses: ["forged-id"] }, COURSES, title)).toEqual([]);
    expect(lines({ asked: true, courses: ["no-track-course"] }, COURSES, title)).toEqual([]);
    expect(
      lines({ asked: true, courses: ["level-2-data-analysis"] }, COURSES, () => undefined),
    ).toEqual([]);
  });
});

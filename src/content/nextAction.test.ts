// nextAction (05-10, 05-CONTEXT "Home next action before progress exists?"): the first shipped,
// non-fixture lesson in study order whose prerequisites are all completed; null when there is none.
import { describe, expect, it } from "vitest";
import { type NextActionLesson, nextAction } from "./nextAction.ts";

function lesson(over: Partial<NextActionLesson> & { id: string }): NextActionLesson {
  return {
    title: `Title of ${over.id}`,
    track: "t00-start-here",
    chapter: "part-a",
    concepts: [`${over.id}-concept`],
    prerequisites: [],
    durationMin: 6,
    status: "shipped",
    fixture: false,
    ...over,
  };
}

const none: ReadonlySet<string> = new Set();

describe("nextAction", () => {
  it("returns null with no lessons or no shipped lesson", () => {
    expect(nextAction([], [], none)).toBeNull();
    const drafts = [lesson({ id: "a", status: "draft" }), lesson({ id: "b", status: "review" })];
    expect(nextAction(drafts, ["a", "b"], none)).toBeNull();
    expect(nextAction([lesson({ id: "c", status: "shippable" })], ["c"], none)).toBeNull();
  });

  it("returns null when the only shipped lesson has an unmet prerequisite", () => {
    const only = [lesson({ id: "b", prerequisites: ["a"] })];
    expect(nextAction(only, ["b"], none)).toBeNull();
    expect(nextAction(only, ["b"], new Set(["a"]))?.lesson.id).toBe("b");
  });

  it("skips a finished lesson and offers the next one", () => {
    const list = [lesson({ id: "a" }), lesson({ id: "b", prerequisites: ["a"] })];
    expect(nextAction(list, ["a", "b"], none)?.lesson.id).toBe("a");
    expect(nextAction(list, ["a", "b"], new Set(["a"]))?.lesson.id).toBe("b");
    expect(nextAction(list, ["a", "b"], new Set(["a", "b"]))).toBeNull();
  });

  it("returns the first shipped lesson in study order, not list order", () => {
    const list = [lesson({ id: "late" }), lesson({ id: "early" })];
    const next = nextAction(list, ["early", "late"], none);
    expect(next?.lesson.id).toBe("early");
  });

  it("skips fixtures and lessons missing from the order", () => {
    const list = [
      lesson({ id: "fx", fixture: true }),
      lesson({ id: "real" }),
      lesson({ id: "unordered" }),
    ];
    expect(nextAction(list, ["fx", "real"], none)?.lesson.id).toBe("real");
    expect(nextAction([lesson({ id: "fx", fixture: true })], ["fx"], none)).toBeNull();
  });

  it("skips an earlier lesson whose prerequisite is unmet and takes the next that is ready", () => {
    const list = [lesson({ id: "a", prerequisites: ["x"] }), lesson({ id: "b" })];
    expect(nextAction(list, ["a", "b"], none)?.lesson.id).toBe("b");
  });

  it("reports track title, part letter and minutes", () => {
    const next = nextAction(
      [lesson({ id: "a", track: "t03-phases-of-play", chapter: "part-c", durationMin: 9 })],
      ["a"],
      none,
    );
    expect(next).toMatchObject({ trackTitle: "Phases of play", partLetter: "C", minutes: 9 });
  });

  it("gives the first concept's summary, whole when it is at most 30 words", () => {
    const next = nextAction([lesson({ id: "a", concepts: ["c1", "c2"] })], ["a"], none, {
      c1: "A short summary. It has two sentences.",
      c2: "Other.",
    });
    expect(next?.summary).toBe("A short summary. It has two sentences.");
  });

  it("cuts a long summary at the last sentence end within 30 words", () => {
    const first = "One two three four five six seven eight nine ten.";
    const second =
      "Eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty.";
    const third =
      "Twenty-one twenty-two twenty-three twenty-four twenty-five twenty-six twenty-seven twenty-eight twenty-nine thirty thirty-one.";
    const next = nextAction([lesson({ id: "a" })], ["a"], none, {
      "a-concept": `${first} ${second} ${third}`,
    });
    expect(next?.summary).toBe(`${first} ${second}`);
    expect((next?.summary ?? "").split(/\s+/).length).toBeLessThanOrEqual(30);
  });

  it("returns an empty summary when the concept has none", () => {
    expect(nextAction([lesson({ id: "a" })], ["a"], none)?.summary).toBe("");
  });
});

describe("nextAction summary without a sentence end", () => {
  it("cuts at 30 words and ends with a full stop", () => {
    const words = Array.from({ length: 40 }, (_, i) => `w${i}`).join(" ");
    const next = nextAction([lesson({ id: "a" })], ["a"], new Set(), { "a-concept": words });
    expect((next?.summary ?? "").split(/\s+/)).toHaveLength(30);
    expect(next?.summary.endsWith(".")).toBe(true);
  });
});

describe("nextAction: the first visit (07-18, D-14)", () => {
  it("returns the app tour first for a fresh profile when it leads the study order", () => {
    const list = [
      lesson({ id: "how-the-app-works", durationMin: 5 }),
      lesson({ id: "pitch-dimensions", track: "t01-the-game" }),
    ];
    const next = nextAction(list, ["how-the-app-works", "pitch-dimensions"], new Set());
    expect(next?.lesson.id).toBe("how-the-app-works");
    expect(next?.minutes).toBe(5);
    const after = nextAction(
      list,
      ["how-the-app-works", "pitch-dimensions"],
      new Set(["how-the-app-works"]),
    );
    expect(after?.lesson.id).toBe("pitch-dimensions");
  });
});

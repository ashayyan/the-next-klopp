// @vitest-environment node
// The D-36 content order of a short session (06-16): due cards, else a low-effort lesson, else early
// reviews, else nothing. Exactly one kind is returned for every input.
import { describe, expect, it } from "vitest";
import {
  isLowEffort,
  MAX_DUE,
  MAX_EARLY,
  type Scored,
  type SessionLesson,
  sessionContent,
} from "./session.ts";

/** `n` cards c1..cn whose retrievability rises with the number (c1 is the most forgotten). */
const cards = (n: number, prefix = "c"): Scored[] =>
  Array.from({ length: n }, (_, i) => ({ id: `${prefix}${i + 1}`, r: 0.5 + i / 100 }));

const lesson = (over: Partial<SessionLesson> = {}): SessionLesson => ({
  id: "l1",
  effort: "low",
  durationMin: 5,
  ...over,
});

describe("sessionContent", () => {
  it("10 due cards give the 6 lowest-retrievability ids", () => {
    // Shuffled input: the order comes from retrievability, not from the list.
    const due = [...cards(10)].reverse();
    expect(sessionContent({ due, nextLesson: lesson(), learned: cards(9, "e") })).toEqual({
      kind: "due",
      ids: ["c1", "c2", "c3", "c4", "c5", "c6"],
    });
    expect(MAX_DUE).toBe(6);
  });

  it("breaks a retrievability tie by card id", () => {
    const due: Scored[] = [
      { id: "b", r: 0.7 },
      { id: "a", r: 0.7 },
    ];
    expect(sessionContent({ due, nextLesson: null, learned: [] })).toEqual({
      kind: "due",
      ids: ["a", "b"],
    });
  });

  it("with nothing due, a next lesson of effort low and 5 minutes is the session", () => {
    expect(sessionContent({ due: [], nextLesson: lesson(), learned: cards(9, "e") })).toEqual({
      kind: "lesson",
      lessonId: "l1",
    });
  });

  it("a 6-minute lesson or a normal-effort lesson is not offered", () => {
    expect(isLowEffort(lesson({ durationMin: 6 }))).toBe(false);
    expect(isLowEffort(lesson({ effort: "normal" }))).toBe(false);
    for (const next of [lesson({ durationMin: 6 }), lesson({ effort: "normal" })]) {
      expect(sessionContent({ due: [], nextLesson: next, learned: cards(2, "e") })).toEqual({
        kind: "early",
        ids: ["e1", "e2"],
      });
    }
  });

  it("with no due card and no qualifying lesson, 9 learned cards give the 4 lowest as early reviews", () => {
    const learned = [...cards(9, "e")].reverse();
    expect(sessionContent({ due: [], nextLesson: null, learned })).toEqual({
      kind: "early",
      ids: ["e1", "e2", "e3", "e4"],
    });
    expect(MAX_EARLY).toBe(4);
  });

  it("gives null when nothing is due, there is no lesson and no card is learned", () => {
    expect(sessionContent({ due: [], nextLesson: null, learned: [] })).toBeNull();
    expect(
      sessionContent({ due: [], nextLesson: lesson({ effort: "normal" }), learned: [] }),
    ).toBeNull();
  });

  it("leaves out a card whose retrievability is not a number", () => {
    const due: Scored[] = [{ id: "bad", r: Number.NaN }, ...cards(1)];
    expect(sessionContent({ due, nextLesson: null, learned: [] })).toEqual({
      kind: "due",
      ids: ["c1"],
    });
  });

  it("returns exactly one kind for every mix of inputs, and never more than the caps", () => {
    for (const dueN of [0, 1, 6, 10]) {
      for (const next of [null, lesson(), lesson({ durationMin: 9 })]) {
        for (const learnedN of [0, 1, 4, 9]) {
          const out = sessionContent({
            due: cards(dueN),
            nextLesson: next,
            learned: cards(learnedN, "e"),
          });
          if (dueN === 0 && next === null && learnedN === 0) {
            expect(out).toBeNull();
            continue;
          }
          if (out === null) {
            expect(dueN === 0 && learnedN === 0 && !(next && isLowEffort(next))).toBe(true);
            continue;
          }
          const keys = Object.keys(out);
          expect(["due", "lesson", "early"]).toContain(out.kind);
          expect(keys).toEqual(out.kind === "lesson" ? ["kind", "lessonId"] : ["kind", "ids"]);
          if (out.kind === "due") expect(out.ids.length).toBeLessThanOrEqual(MAX_DUE);
          if (out.kind === "early") expect(out.ids.length).toBeLessThanOrEqual(MAX_EARLY);
          // The kind follows the order of D-36.
          if (dueN > 0) expect(out.kind).toBe("due");
          else if (next && isLowEffort(next)) expect(out.kind).toBe("lesson");
          else expect(out.kind).toBe("early");
        }
      }
    }
  });
});

describe("sessionContent with a clip (08-31, WG-03, D-36)", () => {
  it("with nothing due and a next clip, the session is that one clip", () => {
    expect(
      sessionContent({ due: [], nextClip: "m1", nextLesson: lesson(), learned: cards(3, "e") }),
    ).toEqual({ kind: "clip", missionId: "m1" });
  });

  it("due cards come before the clip", () => {
    expect(
      sessionContent({ due: cards(2), nextClip: "m1", nextLesson: lesson(), learned: [] }),
    ).toEqual({ kind: "due", ids: ["c1", "c2"] });
  });

  it("with a null or absent nextClip the Phase 6 order is unchanged", () => {
    for (const input of [
      { due: [], nextClip: null, nextLesson: lesson(), learned: [] },
      { due: [], nextLesson: lesson(), learned: [] },
    ]) {
      expect(sessionContent(input)).toEqual({ kind: "lesson", lessonId: "l1" });
    }
    expect(
      sessionContent({ due: [], nextClip: null, nextLesson: null, learned: cards(2, "e") }),
    ).toEqual({ kind: "early", ids: ["e1", "e2"] });
    expect(sessionContent({ due: [], nextClip: null, nextLesson: null, learned: [] })).toBeNull();
  });

  it("the clip kind carries exactly its mission id", () => {
    const out = sessionContent({ due: [], nextClip: "m2", nextLesson: null, learned: [] });
    expect(out && Object.keys(out)).toEqual(["kind", "missionId"]);
  });
});

// The lesson-complete review line (UI-SPEC "Lesson complete (review: false)").
import { describe, expect, it } from "vitest";
import { REVIEW_FREE_LINE, reviewLineFor } from "./LessonComplete.tsx";

describe("reviewLineFor", () => {
  it("says the questions stay in the lesson when every lock-in item opts out of reviews", () => {
    expect(reviewLineFor(0, 0, true)).toBe(
      "These questions stay in this lesson; they don\u2019t join your reviews.",
    );
    expect(reviewLineFor(2, 5, true)).toBe(REVIEW_FREE_LINE);
  });

  it("keeps the other lines unchanged", () => {
    expect(reviewLineFor(1, 0)).toBe(
      "1 question from this lesson joins your reviews, starting tomorrow.",
    );
    expect(reviewLineFor(3, 0)).toBe(
      "3 questions from this lesson join your reviews, starting tomorrow.",
    );
    expect(reviewLineFor(0, 2)).toBe("Its questions are already in your reviews.");
    expect(reviewLineFor(0, 0)).toBeNull();
  });
});

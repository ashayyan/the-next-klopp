// lockInQuestions counts every lock-in question; reviewQuestions leaves out the choice items that
// opt out of reviews with `review: false` (D-13, 07-RESEARCH Pitfall 7).
import { describe, expect, it } from "vitest";
import type { LessonSpec } from "../schemas/lesson.ts";
import { allLockInReviewFree, lockInQuestions, reviewQuestions } from "./lockIn.ts";

const choice = (id: string, review?: boolean): LessonSpec["quiz"][number] => ({
  id,
  type: "choice",
  question: "Which?",
  options: [
    { id: "a", label: "A" },
    { id: "b", label: "B" },
  ],
  answer: "a",
  explanation: "Because.",
  ...(review === undefined ? {} : { review }),
});

const askStep = (itemId: string, stage: "lock-in" | "do" = "lock-in") => ({
  id: `${stage}-${itemId}`,
  stage,
  interaction: { id: "quiz-choice", props: { itemId } },
  dataRefs: [],
});

describe("reviewQuestions", () => {
  it("leaves out review false items and keeps the rest in step order", () => {
    const spec = {
      steps: [askStep("a"), askStep("b"), askStep("c")],
      quiz: [choice("a", false), choice("b", false), choice("c")],
    };
    expect(reviewQuestions(spec)).toEqual(["c"]);
    expect(lockInQuestions(spec)).toEqual(["a", "b", "c"]);
    expect(allLockInReviewFree(spec)).toBe(false);
  });

  it("treats review true like an absent field", () => {
    const spec = { steps: [askStep("a")], quiz: [choice("a", true)] };
    expect(reviewQuestions(spec)).toEqual(["a"]);
  });

  it("flags a lesson whose every lock-in question opts out, never a lesson with none", () => {
    const free = {
      steps: [askStep("a"), askStep("b")],
      quiz: [choice("a", false), choice("b", false)],
    };
    expect(allLockInReviewFree(free)).toBe(true);
    expect(allLockInReviewFree({ steps: [askStep("a", "do")], quiz: [choice("a", false)] })).toBe(
      false,
    );
  });
});

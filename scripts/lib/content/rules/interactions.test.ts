// The interaction rules beyond the fixture folders: every quiz word limit of 05-UI-SPEC
// "Typography" (question 25, option 12, explanation 30 words; 2-4 options) and the order-sequence
// item limits (3-6 items, 10 words each), plus a clean pass for the real fixture lesson.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { LessonSpec, QuizItem } from "../../../../src/schemas/lesson.ts";
import { loadLesson, loadSharedInputs } from "../context.ts";
import { formatIssue, runRules } from "./index.ts";
import { interactionsRules, orderSequenceWordIssue, quizWordIssue } from "./interactions.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");
const words = (n: number) => Array.from({ length: n }, () => "word").join(" ");

const item = (over: Partial<QuizItem> = {}): QuizItem => ({
  id: "q-one",
  type: "choice",
  question: "Does the whole ball have to cross the line?",
  options: [
    { id: "yes", label: "Yes, all of it" },
    { id: "no", label: "No, most of it" },
  ],
  answer: "yes",
  explanation: "The whole ball must cross the goal line.",
  ...over,
});

describe("quiz word limits", () => {
  it("passes an item inside every limit, including the exact limits", () => {
    expect(quizWordIssue(item())).toBeNull();
    expect(
      quizWordIssue(
        item({
          question: words(25),
          options: [
            { id: "a", label: words(12) },
            { id: "b", label: "b" },
          ],
          explanation: words(30),
        }),
      ),
    ).toBeNull();
  });

  it("names the question, an option or the explanation over its limit", () => {
    expect(quizWordIssue(item({ question: words(26) }))).toBe(
      "the question of quiz item “q-one” has 26 words; the limit is 25",
    );
    expect(
      quizWordIssue(
        item({
          options: [
            { id: "yes", label: words(13) },
            { id: "no", label: "No" },
          ],
        }),
      ),
    ).toBe("option “yes” of quiz item “q-one” has 13 words; the limit is 12");
    expect(quizWordIssue(item({ explanation: words(31) }))).toBe(
      "the explanation of quiz item “q-one” has 31 words; the limit is 30",
    );
  });
});

describe("order-sequence item limits", () => {
  const items = (n: number, label = "An action") =>
    Array.from({ length: n }, (_, i) => ({ id: `i${i}`, label }));

  it("passes 3 to 6 items of at most 10 words", () => {
    expect(orderSequenceWordIssue({ items: items(3) })).toBeNull();
    expect(orderSequenceWordIssue({ items: items(6, words(10)) })).toBeNull();
  });

  it("names a list that is too short or too long, or an item over 10 words", () => {
    expect(orderSequenceWordIssue({ items: items(2) })).toBe(
      "items has 2 entries; an order task takes 3 to 6",
    );
    expect(orderSequenceWordIssue({ items: items(7) })).toBe(
      "items has 7 entries; an order task takes 3 to 6",
    );
    expect(orderSequenceWordIssue({ items: items(3, words(11)) })).toBe(
      "item “i0” has 11 words; the limit is 10",
    );
  });
});

describe("the real fixture lesson", () => {
  it("passes the interaction rules", () => {
    const lesson = loadLesson(ROOT, "content/_fixtures/fx-a-goal-in-ten-actions", true);
    const ctx = { ...loadSharedInputs(ROOT), lessons: [lesson] };
    expect(runRules(ctx, interactionsRules).map(formatIssue)).toEqual([]);
    expect((lesson.spec as LessonSpec).steps.some((s) => s.interaction)).toBe(true);
  });
});

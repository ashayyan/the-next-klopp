// lockInQuestions counts every lock-in question; reviewQuestions leaves out the choice items that
// opt out of reviews with `review: false` (D-13, 07-RESEARCH Pitfall 7).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { LessonSpec } from "../schemas/lesson.ts";
import {
  allLockInReviewFree,
  type LockInSpec,
  lockInQuestions,
  reviewQuestions,
} from "./lockIn.ts";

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

const judgeStep = (itemIds: string[], stage: "lock-in" | "do" = "lock-in") => ({
  id: `${stage}-judge`,
  stage,
  interaction: {
    id: "offside-line",
    props: { frames: itemIds.map((itemId) => ({ itemId })) },
  },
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

  it("counts every frame of a lock-in judge step as its own question and review card", () => {
    const ids = ["q-frame-1", "q-frame-2", "q-frame-3", "q-frame-4"];
    const spec = {
      steps: [judgeStep(ids)],
      quiz: ids.map((id) => choice(id)),
    };
    expect(lockInQuestions(spec)).toEqual(ids);
    expect(reviewQuestions(spec)).toEqual(ids);
  });

  it("ignores a judge step outside the lock-in stage", () => {
    const ids = ["q-frame-1", "q-frame-2"];
    const spec = { steps: [judgeStep(ids, "do")], quiz: ids.map((id) => choice(id)) };
    expect(lockInQuestions(spec)).toEqual([]);
  });

  it.each([
    [
      "content/tracks/t01-the-game/part-a/pitch-dimensions",
      ["q-touchline-range", "q-goal-line-range", "q-premier-league-size"],
    ],
    [
      "content/tracks/t01-the-game/part-a/referee-team",
      ["q-referee-final", "q-clear-obvious", "q-pl-corner"],
    ],
  ])("keeps the shipped lesson %s counting exactly as before", (dir, expected) => {
    const spec = JSON.parse(
      readFileSync(join(import.meta.dirname, "..", "..", dir, "lesson.json"), "utf8"),
    ) as LockInSpec;
    expect(lockInQuestions(spec)).toEqual(expected);
  });
});

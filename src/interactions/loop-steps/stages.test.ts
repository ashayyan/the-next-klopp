// The stage cards of the Lesson Loop lesson point at the golden lesson (07-17, threat T-07-40): each
// stage of `loop-steps` names a step of the source lesson whose stage is the same, and every line
// keeps the 20-word limit. A cross-lesson validator rule would be new scope for one lesson, so this
// test pins the pairs instead.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { countWords } from "../../../scripts/lib/words.ts";
import type { LessonSpec } from "../../schemas/lesson.ts";
import { LESSON_STAGES } from "../../schemas/lesson.ts";
import { loopStepsProps } from "../schemas.ts";

const root = join(import.meta.dirname, "..", "..", "..");
const read = (rel: string): LessonSpec =>
  JSON.parse(readFileSync(join(root, rel, "lesson.json"), "utf8")) as LessonSpec;

const loop = read("content/tracks/t00-start-here/part-a/the-lesson-loop");
const loopStep = loop.steps.find((s) => s.interaction?.id === "loop-steps");
const parsed = loopStepsProps.parse(loopStep?.interaction?.props);
const source = read("content/tracks/t01-the-game/part-a/pitch-dimensions");

describe("the Lesson Loop lesson's stage cards", () => {
  it("has one touch step that runs loop-steps over the golden lesson", () => {
    expect(loopStep?.stage).toBe("touch");
    expect(parsed.source).toBe(source.id);
  });

  it("lists the eight Lesson Loop stages in the runtime's order", () => {
    expect(parsed.stages.map((s) => s.stage)).toEqual([...LESSON_STAGES]);
  });

  it("names a step of the golden lesson whose stage is the stage the card stands for", () => {
    for (const entry of parsed.stages) {
      const step = source.steps.find((s) => s.id === entry.stepId);
      expect(step, `${entry.stage}: step “${entry.stepId}” exists in ${source.id}`).toBeDefined();
      expect(step?.stage, `${entry.stepId} has stage ${entry.stage}`).toBe(entry.stage);
    }
  });

  it("keeps every card line to 20 words", () => {
    for (const entry of parsed.stages) {
      expect(countWords(entry.line), `${entry.stage}: ${entry.line}`).toBeLessThanOrEqual(20);
    }
  });

  it("names the scene the Do thumbnail draws, a data ref the lesson lists", () => {
    expect(parsed.scene).toBeDefined();
    expect(loop.dataRefs).toContain(parsed.scene);
    expect(loopStep?.dataRefs).toContain(parsed.scene);
  });
});

// The Beat rule (08.1-14, ADR 0039): a Beat belongs directly inside one Step of a case-study
// lesson, t a plain non-negative number, label short, four at most per step. Synthetic lessons
// through the real parser, one case per behavior line of the plan.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { LessonSpec } from "../../../../src/schemas/lesson.ts";
import { loadSharedInputs } from "../context.ts";
import { parseLesson } from "../parse.ts";
import { formatIssue, type LessonInput, runRules } from "./index.ts";
import { safetyRules } from "./safety.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");
const shared = loadSharedInputs(ROOT);

function lessonWith(mdxText: string, template = "case-study"): LessonInput {
  const spec = {
    id: "fx-synthetic",
    template,
    status: "draft",
    steps: [{ id: "see-the-story", stage: "see", dataRefs: [] }],
    quiz: [],
  } as unknown as LessonSpec;
  const mdxPath = "content/_fixtures/fx-synthetic/lesson.mdx";
  return {
    dir: "content/_fixtures/fx-synthetic",
    specPath: "content/_fixtures/fx-synthetic/lesson.json",
    mdxPath,
    specText: JSON.stringify(spec),
    mdxText,
    spec,
    tree: parseLesson(mdxPath, mdxText),
    parseError: null,
    steps: [],
    fixture: true,
  };
}

const beatLines = (lesson: LessonInput) =>
  runRules(
    { ...shared, lessons: [lesson] },
    safetyRules.filter((r) => r.id === "beat-outside-case-study"),
  ).map(formatIssue);

const inStep = (inner: string) =>
  `<Step id="see-the-story">\n\n## The story\n\n${inner}\n\n</Step>\n`;

describe("beat-outside-case-study", () => {
  it("passes a well-formed beat inside a case-study step", () => {
    expect(
      lessonWith
        ? beatLines(lessonWith(inStep('<Beat t="0" label="The pass">\n\nWords.\n\n</Beat>')))
        : [],
    ).toEqual([]);
  });

  it("reports a Beat in a lesson whose template is not case-study, naming the step", () => {
    const lines = beatLines(lessonWith(inStep('<Beat t="0">\n\nWords.\n\n</Beat>'), "regulation"));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain("beat-outside-case-study");
    expect(lines[0]).toContain("see-the-story");
  });

  it("reports an attribute outside t and label", () => {
    const lines = beatLines(lessonWith(inStep('<Beat t="0" speed="2">\n\nWords.\n\n</Beat>')));
    expect(lines.some((l) => l.includes("not a beat attribute"))).toBe(true);
  });

  it("reports a t that is not a plain non-negative number", () => {
    for (const bad of [
      '<Beat t="-1">\n\nW.\n\n</Beat>',
      '<Beat t="abc">\n\nW.\n\n</Beat>',
      "<Beat>\n\nW.\n\n</Beat>",
    ]) {
      const lines = beatLines(lessonWith(inStep(bad)));
      expect(lines.some((l) => l.includes("not a beat time"))).toBe(true);
    }
  });

  it("reports a label over 40 characters", () => {
    const long = "x".repeat(41);
    const lines = beatLines(lessonWith(inStep(`<Beat t="0" label="${long}">\n\nW.\n\n</Beat>`)));
    expect(lines.some((l) => l.includes("passes 40"))).toBe(true);
  });

  it("reports a step with five beats", () => {
    const five = [0, 1, 2, 3, 4].map((t) => `<Beat t="${t}">\n\nW.\n\n</Beat>`).join("\n\n");
    const lines = beatLines(lessonWith(inStep(five)));
    expect(lines.some((l) => l.includes("more than four beats"))).toBe(true);
  });

  it("reports a Beat that is not directly inside a Step", () => {
    const lines = beatLines(lessonWith('<Beat t="0">\n\nWords.\n\n</Beat>\n'));
    expect(lines.some((l) => l.includes("not directly inside a <Step>"))).toBe(true);
  });
});

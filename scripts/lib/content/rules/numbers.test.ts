// bare-number and num-kind (05-08 Task 3, 05-RESEARCH Pattern 4).
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadLesson, loadSharedInputs } from "../context.ts";
import { parseLesson } from "../parse.ts";
import { extractSteps } from "../steps.ts";
import { formatIssue, RULES, runRules } from "./index.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");
const shared = loadSharedInputs(ROOT);
const base = loadLesson(ROOT, "content/_fixtures/invalid/bare-number", true);

function issues(heading: string, body: string): string[] {
  const mdxText = `<Step id="s">\n\n## ${heading}\n\n${body}\n\n</Step>\n`;
  const tree = parseLesson(base.mdxPath, mdxText);
  const lesson = { ...base, mdxText, tree, steps: extractSteps(tree), parseError: null };
  const rules = RULES.filter((r) => r.id === "bare-number" || r.id === "num-kind");
  return runRules({ ...shared, lessons: [lesson] }, rules).map(formatIssue);
}

const numbers = (out: string[]) => out.map((l) => /“([^”]*)”/.exec(l)?.[1]);

describe("bare-number", () => {
  it("reports 18 and not a 4-3-3 formation", () => {
    const out = issues("Heading", "It took 18 seconds and a 4-3-3 shape.");
    expect(out).toEqual([
      'content/_fixtures/invalid/bare-number/lesson.mdx:5 bare-number: “18” in step “s” has no source. Wrap it in <Stat>, <Fact>, <Rule> or <Contested>, or in <Num kind="…"> if it is a shirt number, ordinal, formation, time in the lesson or a count on screen.',
    ]);
  });

  it("allows 4-2-3-1 and 3-4-2-1, with an en dash too, but not a score or a decimal", () => {
    expect(issues("Heading", "A 4-2-3-1 or a 3–4–2–1.")).toEqual([]);
    // Issues on one line sort by message, so compare the set of numbers.
    expect(numbers(issues("Heading", "It ended 5-0 and 1.5-2-3.")).sort()).toEqual([
      "0",
      "1",
      "2",
      "3",
      "5",
      "5",
    ]);
  });

  it("allows a leading ordinal in the step heading only", () => {
    expect(issues("1. First touch", "Words.")).toEqual([]);
    expect(issues("2) Second touch", "Words.")).toEqual([]);
    expect(numbers(issues("The 1990s", "Words."))).toEqual(["1990"]);
    // "1. x" in a body would be a list marker, not text; an escaped dot keeps it a paragraph.
    expect(numbers(issues("Heading", "1\\. Not a heading"))).toEqual(["1"]);
    expect(numbers(issues("Heading", "### 3. A lower heading"))).toEqual(["3"]);
  });

  it("skips digits inside claim components, Num, code and inline code", () => {
    const body = [
      'A <Fact source="src-a">10 men</Fact>, <Stat data="d/v1-a/f.json#/x">18.4 s</Stat>, <Num kind="shirt">9</Num> and `4 spaces`.',
      "",
      '<Rule source="src-ifab-laws-2026-27" law="Law 10">',
      "",
      "Law 10 says so.",
      "",
      "</Rule>",
      "",
      '<Contested sides={[{ claim: "A 2", source: "x" }, { claim: "B 3", source: "y" }]}>',
      "",
      "Is 1 enough?",
      "",
      "</Contested>",
      "",
      "```",
      "x = 42",
      "```",
    ].join("\n");
    expect(issues("Heading", body)).toEqual([]);
  });

  it("reports an ordered list that does not start at 1, not one that does", () => {
    expect(numbers(issues("Heading", "1987. The year it changed."))).toEqual(["1987"]);
    expect(numbers(issues("Heading", "0. Zero first."))).toEqual(["0"]);
    expect(issues("Heading", "1. First\n2. Second")).toEqual([]);
  });

  it("checks Visual children: they show on the same screen", () => {
    // Issues on one line sort by message, so compare the set of numbers.
    const out = issues("Heading", "<Visual>\n\nSalah scored 32 in 2018\n\n</Visual>");
    expect(numbers(out).sort()).toEqual(["2018", "32"]);
  });

  it("does not exempt a claim component that names no source", () => {
    expect(numbers(issues("Heading", "Salah scored <Fact>32 goals</Fact> here."))).toEqual(["32"]);
    expect(
      numbers(
        issues(
          "Heading",
          '<Contested sides={[{ claim: "Only one side", source: "x" }]}>\n\nIs 1 enough?\n\n</Contested>',
        ),
      ),
    ).toEqual(["1"]);
  });

  it("gives one issue per digit run with its own line", () => {
    const out = issues("Heading", "One 7 here\nand 8 and 9 there.");
    expect(out.map((l) => l.split(" ")[0])).toEqual([
      "content/_fixtures/invalid/bare-number/lesson.mdx:5",
      "content/_fixtures/invalid/bare-number/lesson.mdx:6",
      "content/_fixtures/invalid/bare-number/lesson.mdx:6",
    ]);
    expect(numbers(out)).toEqual(["7", "8", "9"]);
  });

  it("does not catch number words (documented limit)", () => {
    expect(issues("Heading", "Ten passes, then a goal.")).toEqual([]);
  });
});

describe("num-kind", () => {
  it("accepts the closed list", () => {
    for (const kind of ["shirt", "ordinal", "formation", "time-in-lesson", "count-on-screen"]) {
      expect(issues("Heading", `The <Num kind="${kind}">9</Num> here.`)).toEqual([]);
    }
  });

  it("fails another kind, and a Num with no kind", () => {
    expect(issues("Heading", 'City led <Num kind="score">5</Num>.')).toEqual([
      'content/_fixtures/invalid/bare-number/lesson.mdx:5 num-kind: <Num kind="score"> is not a known kind. Use shirt, ordinal, formation, time-in-lesson or count-on-screen.',
    ]);
    expect(issues("Heading", "City led <Num>5</Num>.")).toHaveLength(1);
  });
});

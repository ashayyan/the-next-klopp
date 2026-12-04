// Lesson MDX to plain step text (ADR 0031, CONTEXT D-01).
import { describe, expect, it } from "vitest";
import { contestedSides, mdxSteps, plainText } from "./mdx-text.ts";

const MDX = `<Step id="hook-who">

## Who runs a match?

<Visual scene="x.json" at="end" />

A goal goes in. Whose decision counts?

</Step>

<Step id="see-final">

## The referee has the last word

<Rule source="src-ifab-laws-2026-27" law="Law 5" premierLeague="src-pl-laws-2026-27">

The referee's decisions are **final**. The <Term id="var">VAR</Term> assists.

</Rule>

<Fact source="src-ifab-var-protocol">The referee decides first</Fact>.

</Step>

<Step id="see-contested">

## Has VAR changed the game?

<Contested sides={[{ claim: "Correct decisions rose to 96 per cent.", source: "src-a" }, { claim: "Checks are too slow.", source: "src-b" }]}>

Both views come from one article.

</Contested>

</Step>`;

describe("mdxSteps", () => {
  it("returns one entry per Step block with its heading", () => {
    const steps = mdxSteps(MDX);
    expect(steps.map((s) => s.id)).toEqual(["hook-who", "see-final", "see-contested"]);
    expect(steps[0]?.heading).toBe("Who runs a match?");
  });

  it("keeps the words inside components and drops self-closing ones and markdown marks", () => {
    const step = mdxSteps(MDX)[1];
    expect(step?.text).toBe(
      "The referee has the last word The referee's decisions are final. The VAR assists. The referee decides first.",
    );
  });

  it("collects Fact, Rule and Premier League sources", () => {
    expect(mdxSteps(MDX)[1]?.sources).toEqual([
      "src-ifab-laws-2026-27",
      "src-pl-laws-2026-27",
      "src-ifab-var-protocol",
    ]);
  });

  it("reads both sides of a Contested block, with their sources", () => {
    const step = mdxSteps(MDX)[2];
    expect(step?.contested).toEqual([
      { claim: "Correct decisions rose to 96 per cent.", source: "src-a" },
      { claim: "Checks are too slow.", source: "src-b" },
    ]);
    expect(step?.sources).toEqual(["src-a", "src-b"]);
    expect(step?.text).toContain("Contested. Side 1: Correct decisions rose to 96 per cent.");
    expect(step?.text).toContain("Side 2: Checks are too slow.");
  });

  it("a step without a Contested block is not contested", () => {
    expect(mdxSteps(MDX)[0]?.contested).toBeNull();
    expect(contestedSides('<Fact source="x">a</Fact>')).toEqual([]);
  });

  it("plainText collapses space and keeps punctuation tight", () => {
    expect(plainText('A  <Num kind="t">about 4 min</Num> .\n\nB')).toBe("A about 4 min. B");
  });
});

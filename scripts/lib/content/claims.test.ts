// Claim extraction (05-08, 05-RESEARCH Pattern 7): deterministic claim ids in document order,
// one claim per <Contested> side, data refs for data-bound stats, per-step source order.
import { describe, expect, it } from "vitest";
import { extractClaims, stepCitationOrder } from "./claims.ts";
import { parseLesson } from "./parse.ts";

const MDX = `<Step id="hook">

## Two facts

City scored <Fact source="src-a">after a long chain</Fact> and <Fact source="src-b">Sané finished it</Fact>.

The move took <Stat data="wyscout/v1-809b8aff1fda/scene.json#/duration" value="18.4" unit="s">from first touch to goal</Stat> and <Fact source="src-a">ended in the net</Fact>.

</Step>

<Step id="argue">

## Shapes

<Contested sides={[{ claim: "Shape decides", source: "src-c" }, { claim: "It does not", source: "src-d" }]}>

Are formations real?

</Contested>

<Rule source="src-ifab" law="Law 10">

The whole ball must cross the line.

</Rule>

</Step>
`;

const tree = parseLesson("lesson.mdx", MDX);

const MDX_LEAGUE = [
  '<Step id="s">',
  '<Rule source="src-ifab" law="Law 3" premierLeague="src-pl">',
  "The words.",
  "</Rule>",
  '<Fact source="src-a" premierLeague="src-pl">A fact</Fact>',
  "</Step>",
].join(String.fromCharCode(10).repeat(2));

describe("extractClaims", () => {
  const claims = extractClaims(tree);

  it("lists the Premier League source of a <Rule premierLeague> after the dated Law (08-17)", () => {
    const withLeague = extractClaims(parseLesson("lesson.mdx", MDX_LEAGUE));
    expect(withLeague.map((c) => c.sourceIds)).toEqual([["src-ifab", "src-pl"], ["src-a"]]);
  });

  it("lists every claim in document order with ids counted per step and component", () => {
    expect(claims.map((c) => c.claimId)).toEqual([
      "hook/fact-1",
      "hook/fact-2",
      "hook/stat-1",
      "hook/fact-3",
      "argue/contested-1.side-1",
      "argue/contested-1.side-2",
      "argue/rule-1",
    ]);
  });

  it("records component, step, line, sources, data ref and text", () => {
    expect(claims[0]).toEqual({
      claimId: "hook/fact-1",
      component: "Fact",
      stepId: "hook",
      line: 5,
      sourceIds: ["src-a"],
      dataRef: null,
      text: "after a long chain",
    });
    expect(claims[2]).toMatchObject({
      component: "Stat",
      line: 7,
      sourceIds: [],
      dataRef: "wyscout/v1-809b8aff1fda/scene.json",
      text: "from first touch to goal",
    });
    expect(claims[5]).toMatchObject({
      component: "Contested",
      stepId: "argue",
      line: 15,
      sourceIds: ["src-d"],
      dataRef: null,
      text: "It does not",
    });
    expect(claims[6]).toMatchObject({
      component: "Rule",
      line: 21,
      sourceIds: ["src-ifab"],
      text: "The whole ball must cross the line.",
    });
  });

  it("gives every claim id the verification-record shape", () => {
    for (const c of claims) {
      expect(c.claimId).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z]+-\d+(?:\.side-\d+)?$/);
    }
  });

  it("gives no sides for a <Contested> whose sides are not a static literal", () => {
    const t = parseLesson(
      "x.mdx",
      '<Step id="s">\n\n<Contested sides={others}>\n\nQ\n\n</Contested>\n\n</Step>\n',
    );
    expect(extractClaims(t)).toEqual([]);
  });
});

describe("stepCitationOrder", () => {
  it("lists registry ids per step in order of first appearance, data refs excluded", () => {
    expect(stepCitationOrder(extractClaims(tree))).toEqual({
      hook: ["src-a", "src-b"],
      argue: ["src-c", "src-d", "src-ifab"],
    });
  });

  it("adds data:<dataset>/<version> keys for data-bound stats when asked", () => {
    expect(stepCitationOrder(extractClaims(tree), {}, { data: true })).toEqual({
      hook: ["src-a", "src-b", "data:wyscout/v1-809b8aff1fda"],
      argue: ["src-c", "src-d", "src-ifab"],
    });
  });

  it("numbers an alias and its registry id as one source", () => {
    expect(stepCitationOrder(extractClaims(tree), { "src-b": "src-a" })).toEqual({
      hook: ["src-a"],
      argue: ["src-c", "src-d", "src-ifab"],
    });
  });
});

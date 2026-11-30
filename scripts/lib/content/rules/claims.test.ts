// citation, source-unlisted and data-ref against the real registry, catalog and deny-manifest
// (05-08 Task 2 behaviour). Each case edits one fixture lesson in memory.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { LessonSpec } from "../../../../src/schemas/lesson.ts";
import { loadLesson, loadSharedInputs } from "../context.ts";
import { parseLesson } from "../parse.ts";
import { extractSteps } from "../steps.ts";
import { formatIssue, type LessonInput, RULES, runRules } from "./index.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");
const shared = loadSharedInputs(ROOT);
const base = loadLesson(ROOT, "content/_fixtures/invalid/citation", true);

const WYSCOUT = "wyscout/v1-809b8aff1fda/scene-wyscout-2499754-sane-goal.json";

function lesson(patch: Partial<LessonSpec>, body = "Plain words only."): LessonInput {
  const spec = { ...(base.spec as LessonSpec), sources: [], dataRefs: [], ...patch };
  const mdxText = `<Step id="s">\n\n## Heading\n\n${body}\n\n</Step>\n`;
  const tree = parseLesson(base.mdxPath, mdxText);
  return {
    ...base,
    spec,
    specText: JSON.stringify(spec, null, 2),
    mdxText,
    tree,
    steps: extractSteps(tree),
    parseError: null,
  };
}

function issues(input: LessonInput, ids: string[]): string[] {
  const rules = RULES.filter((r) => ids.includes(r.id));
  return runRules({ ...shared, lessons: [input] }, rules).map(formatIssue);
}

describe("citation and source-unlisted", () => {
  const ids = ["citation", "source-unlisted"];

  it("passes a registry id and an alias in sources[]", () => {
    expect(
      issues(
        lesson({ sources: ["src-ifab-laws-2026-27", "src-nature-wyscout-soccer-logs-paper"] }),
        ids,
      ),
    ).toEqual([]);
  });

  it("fails an id that is neither a registry id nor an alias, in sources[] and on a claim", () => {
    const out = issues(
      lesson({ sources: ["src-made-up"] }, 'A <Fact source="src-made-up">claim</Fact> here.'),
      ids,
    );
    expect(out).toHaveLength(2);
    expect(out.every((l) => l.includes("citation: Source “src-made-up” is not in"))).toBe(true);
  });

  it("fails a Fact citing a registry id missing from sources[]", () => {
    expect(issues(lesson({}, 'A <Fact source="src-ifab-laws-2026-27">claim</Fact>.'), ids)).toEqual(
      [
        "content/_fixtures/invalid/citation/lesson.mdx:5 source-unlisted: Source “src-ifab-laws-2026-27” is cited in step “s” but missing from sources[] in lesson.json. Add it there.",
      ],
    );
  });

  it("matches an alias on the claim with its registry id in sources[]", () => {
    expect(
      issues(
        lesson(
          { sources: ["src-nature-pappalardo-wyscout-events"] },
          '<Fact source="src-pappalardo-wyscout-dataset-paper">claim</Fact>.',
        ),
        ids,
      ),
    ).toEqual([]);
  });

  it("checks every side of a <Contested>", () => {
    const out = issues(
      lesson(
        { sources: ["src-ifab-laws-2026-27"] },
        '<Contested sides={[{ claim: "A", source: "src-ifab-laws-2026-27" }, { claim: "B", source: "src-nope" }]}>\n\nQ\n\n</Contested>',
      ),
      ids,
    );
    expect(out.map((l) => l.split(" ")[1])).toEqual(["citation:", "source-unlisted:"]);
  });
});

describe("data-ref", () => {
  const ids = ["data-ref"];

  it("passes a published file whose manifest has the same version", () => {
    expect(
      issues(lesson({ dataRefs: [WYSCOUT] }, `<Stat data="${WYSCOUT}#/x">t</Stat>.`), ids),
    ).toEqual([]);
  });

  it("fails the same file under a version that is not published", () => {
    const ref = WYSCOUT.replace("v1-809b8aff1fda", "v1-000000000000");
    const input = lesson({ dataRefs: [ref] });
    const line = input.specText.split("\n").findIndex((l) => l.includes(ref)) + 1;
    expect(issues(input, ids)).toEqual([
      `content/_fixtures/invalid/citation/lesson.json:${line} data-ref: Data ref “${ref}” has no published artifact with that version. Run npm run data, or pin the version in the dataset’s manifest.json.`,
    ]);
  });

  it("fails a file the published version does not list", () => {
    const ref = "wyscout/v1-809b8aff1fda/not-there.json";
    expect(issues(lesson({ dataRefs: [ref] }), ids)).toHaveLength(1);
  });

  it("fails local-only data in a shippable or shipped lesson before any existence check", () => {
    for (const status of ["shippable", "shipped"] as const) {
      const out = issues(lesson({ status, dataRefs: ["statsbomb/v1-000000000000/x.json"] }), ids);
      expect(out).toHaveLength(1);
      expect(out[0]).toContain("points at local-only data (ADR 0008)");
    }
  });

  it("resolves local-only data in a draft against data/ on disk, so a missing version fails", () => {
    const out = issues(lesson({ dataRefs: ["statsbomb/v1-000000000000/x.json"] }), ids);
    expect(out).toHaveLength(1);
    expect(out[0]).toContain("has no published artifact");
  });

  it("fails a <Stat data> ref missing from dataRefs[]", () => {
    expect(issues(lesson({}, `<Stat data="${WYSCOUT}#/x">t</Stat>.`), ids)).toEqual([
      `content/_fixtures/invalid/citation/lesson.mdx:5 data-ref: Data ref “${WYSCOUT}” is used in step “s” but missing from dataRefs[] in lesson.json. Add it there.`,
    ]);
  });

  it("reads <Visual scene>, step dataRefs[] and interaction props scene and data", () => {
    const bad = "wyscout/v1-000000000000/a.json";
    const input = lesson(
      {
        dataRefs: [WYSCOUT],
        steps: [
          {
            id: "s",
            stage: "hook",
            dataRefs: [bad],
            interaction: { id: "scene-playback", props: { scene: WYSCOUT, nested: { data: bad } } },
          },
        ],
      },
      `<Visual scene="${WYSCOUT}">\n\nPicture\n\n</Visual>`,
    );
    const out = issues(input, ids);
    // `bad` is reported once (first place it appears); the interaction's `data` is not in dataRefs[].
    expect(out.filter((l) => l.includes("has no published artifact"))).toHaveLength(1);
    expect(out.filter((l) => l.includes("missing from dataRefs[]"))).toHaveLength(1);
    expect(out).toHaveLength(2);
  });
});

describe("rule-dates with a Premier League rule (08-17)", () => {
  const body = (attrs: string) =>
    `<Rule source="src-ifab-laws-2026-27" law="Law 3"${attrs}>\n\nThe words.\n\n</Rule>`;
  const spec = { sources: ["src-ifab-laws-2026-27", "src-pl-laws-2026-27"] };
  const ids = ["rule-dates", "citation", "source-unlisted", "claim-source"];

  it("asks for dates on the Law only; the League source has none and is not asked", () => {
    const input = lesson(spec, body(' premierLeague="src-pl-laws-2026-27"'));
    expect(issues(input, ids)).toEqual([]);
  });

  it("still asks for the dates when the Law itself has none", () => {
    const input = lesson(
      { sources: ["src-pl-laws-2026-27"] },
      '<Rule source="src-pl-laws-2026-27" law="Law 3">\n\nThe words.\n\n</Rule>',
    );
    expect(issues(input, ["rule-dates"]).length).toBeGreaterThan(0);
  });

  it("checks the League source like any other citation: it must exist and be listed", () => {
    const unknown = lesson(spec, body(' premierLeague="src-pl-no-such"'));
    expect(issues(unknown, ids).join("\n")).toContain("Source “src-pl-no-such” is not in");
    const unlisted = lesson(
      { sources: ["src-ifab-laws-2026-27"] },
      body(' premierLeague="src-pl-laws-2026-27"'),
    );
    expect(issues(unlisted, ids).join("\n")).toContain(
      "Source “src-pl-laws-2026-27” is cited in step “s” but missing from sources[]",
    );
  });
});

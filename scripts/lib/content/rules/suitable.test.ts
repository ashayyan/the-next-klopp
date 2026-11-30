// source-suitable (ADR 0019): a registry entry marked `unsuitable` is never cited by a lesson, the
// placement items, the PFSA course list (content/pfsa/pfsa.json, ADR 0020), the glossary or the role cards. Each case marks one
// registry entry unsuitable in memory, or points one citation at the real unsuitable entry, and
// runs only this rule. The last cases pin the committed registry and the committed content.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { LessonSpec } from "../../../../src/schemas/lesson.ts";
import { loadContext, loadLesson, loadSharedInputs } from "../context.ts";
import { parseLesson } from "../parse.ts";
import { extractSteps } from "../steps.ts";
import { formatIssue, type LessonInput, RULES, type RuleContext, runRules } from "./index.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");
const shared = loadSharedInputs(ROOT);
const base = loadLesson(ROOT, "content/_fixtures/invalid/citation", true);
const SUITABLE_RULES = RULES.filter((r) => r.id === "source-suitable");

/** The source the casino link made unsuitable (07-REVIEW-FIX). */
const CASINO = "src-breakingthelines-watch-space";
/** A source that is fine to cite. */
const FINE = "src-ifab-laws-2026-27";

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

function run(ctx: Partial<RuleContext>): string[] {
  return runRules(
    {
      ...shared,
      lessons: [],
      placement: null,
      pfsa: null,
      glossary: null,
      roleCards: null,
      // The real chapters file cites the same fine source, so a case that counts issues leaves it out.
      chapters: null,
      ...ctx,
    },
    SUITABLE_RULES,
  ).map(formatIssue);
}

/** The shared registry with `unsuitable` set on one entry. */
function marked(id: string, reason = "gambling-promotion") {
  return shared.registry.map((e) => (e.id === id ? { ...e, unsuitable: reason } : e));
}

describe("source-suitable", () => {
  it("is registered", () => {
    expect(SUITABLE_RULES).toHaveLength(1);
  });

  it("passes when no entry is marked", () => {
    const registry = shared.registry.map(({ unsuitable: _drop, ...e }) => e);
    expect(run({ registry, lessons: [lesson({ sources: [CASINO, FINE] })] })).toEqual([]);
  });

  it("fails a lesson that lists a marked source in sources[]", () => {
    const out = run({ registry: marked(FINE), lessons: [lesson({ sources: [FINE] })] });
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(
      "source-suitable: Source “src-ifab-laws-2026-27” is marked unsuitable",
    );
    expect(out[0]).toContain("gambling-promotion");
    expect(out[0]).toContain("lesson.json:");
  });

  it("fails a lesson claim that cites a marked source", () => {
    const out = run({
      registry: marked(FINE),
      lessons: [lesson({}, `A <Fact source="${FINE}">claim</Fact> here.`)],
    });
    expect(out).toHaveLength(1);
    expect(out[0]).toContain("lesson.mdx:5 source-suitable");
  });

  it("fails a citation made through an alias of a marked source", () => {
    const [alias, canonical] = Object.entries(shared.aliases.aliases)[0] ?? [];
    expect(alias).toBeDefined();
    const out = run({
      registry: marked(canonical as string),
      lessons: [lesson({ sources: [alias as string] })],
    });
    expect(out).toHaveLength(1);
  });

  it("fails a placement item that cites a marked source", () => {
    const data = structuredClone(shared.placement?.data);
    if (shared.placement === null || data == null) throw new Error("no placement file");
    const first = data.parts[0]?.items[0];
    if (first === undefined) throw new Error("no item");
    first.sources = [CASINO];
    const text = JSON.stringify(data, null, 2);
    const out = run({ placement: { ...shared.placement, data, text } });
    expect(out).toHaveLength(1);
    expect(out[0]).toMatch(/^content\/placement\/placement\.json:\d+ source-suitable: /);
  });

  it("fails a PFSA course list that cites a marked source", () => {
    const data = structuredClone(shared.pfsa?.data);
    if (shared.pfsa === null || data == null) throw new Error("no PFSA file");
    data.source = CASINO;
    const text = JSON.stringify(data, null, 2);
    const out = run({ pfsa: { ...shared.pfsa, data, text } });
    expect(out).toHaveLength(1);
    expect(out[0]).toMatch(/^content\/pfsa\/pfsa\.json:\d+ source-suitable: /);
  });

  it("fails a glossary entry that cites a marked source", () => {
    if (shared.glossary?.data == null) throw new Error("no glossary file");
    const data = structuredClone(shared.glossary.data);
    const entry = data.entries[0];
    if (entry === undefined) throw new Error("no entry");
    entry.sources = [CASINO];
    const text = JSON.stringify(data, null, 2);
    const out = run({ glossary: { ...shared.glossary, data, text } });
    expect(out).toHaveLength(1);
    expect(out[0]).toContain("content/glossary.json");
  });

  it("fails a role card line that cites a marked source", () => {
    if (shared.roleCards?.data == null) throw new Error("no role cards file");
    const data = structuredClone(shared.roleCards.data);
    // Point every `sources` array of the first card at the casino page.
    const point = (v: unknown): void => {
      if (Array.isArray(v)) for (const x of v) point(x);
      else if (v !== null && typeof v === "object") {
        const o = v as Record<string, unknown>;
        if (Array.isArray(o.sources)) o.sources = [CASINO];
        for (const x of Object.values(o)) point(x);
      }
    };
    point(data.roles[0]);
    const text = JSON.stringify(data, null, 2);
    const out = run({ roleCards: { ...shared.roleCards, data, text } });
    expect(out.length).toBeGreaterThan(0);
    expect(out.every((l) => l.includes("role-cards.json"))).toBe(true);
  });
});

describe("the committed registry and content", () => {
  it("marks the casino-linking page unsuitable", () => {
    const entry = shared.registry.find((e) => e.id === CASINO);
    expect(entry?.unsuitable).toBe("gambling-promotion");
  });

  it("holds no citation of an unsuitable source in the lessons, placement, glossary or role cards", () => {
    const ctx = loadContext(ROOT);
    expect(runRules(ctx, SUITABLE_RULES).map(formatIssue)).toEqual([]);
  });
});

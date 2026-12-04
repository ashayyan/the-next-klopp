// The What's new build feed rules (FEED-01, T-14-01): an entry's deep link must be one of the app's
// study routes and its atom id must be on the roadmap. Old entries without the new fields stay valid.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { whatsNewSchema } from "../../../../src/schemas/lesson.ts";
import { routePatterns } from "../../feed.ts";
import { loadSharedInputs } from "../context.ts";
import { formatIssue, RULES, runRules } from "./index.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");
const shared = loadSharedInputs(ROOT);
const feedRules = RULES.filter((r) => r.id === "whats-new");
const feedRefs = {
  routes: routePatterns('{ path: "/whats-new" }, { path: "/learn/:lessonId" }, { path: "*" }'),
  atomIds: ["T01.1.1"],
};

function run(entry: Record<string, unknown>, refs: typeof feedRefs | null = feedRefs): string[] {
  const text = JSON.stringify({
    schemaVersion: 1,
    entries: [{ date: "2026-12-04", title: "T", summary: "S", lessonIds: [], ...entry }],
  });
  const data = whatsNewSchema.parse(JSON.parse(text));
  const whatsNew = { file: "content/whats-new.json", text, data };
  return runRules({ ...shared, lessons: [], whatsNew, feedRefs: refs }, feedRules).map(formatIssue);
}

describe("whats-new feed rules", () => {
  it("passes an entry without the build fields", () => {
    expect(run({})).toEqual([]);
  });

  it("passes a known route and a known atom", () => {
    expect(run({ href: "/learn/pitch-dimensions", atom: "T01.1.1", kind: "atom" })).toEqual([]);
    expect(run({ href: "/whats-new", atom: null, kind: "platform", phase: "14" })).toEqual([]);
  });

  it("fails a link that is not a route of the app", () => {
    const issues = run({ href: "/nowhere" });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toContain("links to “/nowhere”, which is not a route of the app");
  });

  it("fails a dev route", () => {
    expect(run({ href: "/dev/pitch" })[0]).toContain("not a route of the app");
  });

  it("fails an atom id that is not on the roadmap", () => {
    const issues = run({ atom: "T09.9.9" });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toContain("names atom “T09.9.9”, which is not in docs/coverage/atoms.json");
  });

  it("skips the route and atom checks when the tree has no route table", () => {
    expect(run({ href: "/nowhere", atom: "T09.9.9" }, null)).toEqual([]);
  });
});

describe("whats-new entry schema", () => {
  const parse = (entry: Record<string, unknown>) =>
    whatsNewSchema.safeParse({
      schemaVersion: 1,
      entries: [{ date: "2026-12-04", title: "T", summary: "S", lessonIds: [], ...entry }],
    }).success;

  it("accepts the build fields", () => {
    expect(parse({ phase: "8.1", atom: "T01.3.1", kind: "chapter", href: "/tracks/t01" })).toBe(
      true,
    );
    expect(parse({ phase: "14", atom: null, kind: "fix" })).toBe(true);
  });

  it("rejects an external or protocol-relative link, a backslash and a dot-dot path", () => {
    for (const href of [
      "https://example.com",
      "//example.com",
      "javascript:alert(1)",
      "/\\example.com",
      "/a/../b",
      "/a b",
      "tracks",
    ])
      expect(parse({ href }), href).toBe(false);
  });

  it("rejects a bad kind, phase, atom and unknown field", () => {
    expect(parse({ kind: "news" })).toBe(false);
    expect(parse({ phase: "phase-14" })).toBe(false);
    expect(parse({ atom: "T1.1" })).toBe(false);
    expect(parse({ extra: 1 })).toBe(false);
  });

  it("keeps the real feed valid and covers phases 5, 7 and 8 and the phase-14 entry", () => {
    const real = whatsNewSchema.parse(
      JSON.parse(readFileSync(join(ROOT, "content", "whats-new.json"), "utf8")),
    );
    const phases = new Set(real.entries.map((e) => e.phase));
    for (const phase of ["5", "7", "8", "14"]) expect(phases.has(phase)).toBe(true);
    expect(real.entries.find((e) => e.phase === "14")?.kind).toBe("platform");
  });
});

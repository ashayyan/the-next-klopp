// Behaviour tests for the role and competency coverage report (QA-04) on temporary trees.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildReport, main, renderMarkdown } from "./role-report.ts";

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

function put(root: string, rel: string, body: unknown): void {
  const full = join(root, rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, typeof body === "string" ? body : JSON.stringify(body));
}

function lesson(id: string, status: string, roles: string[], competencies: string[]) {
  return {
    id,
    version: 1,
    title: id,
    track: "t01-the-game",
    chapter: "part-a",
    concepts: ["scoring-a-goal"],
    prerequisites: [],
    durationMin: 7,
    effort: "normal",
    status,
    author: "test",
    roles,
    competencies,
    template: "concept",
    steps: [{ id: "hook-one", stage: "hook", dataRefs: [] }],
    quiz: [],
    sources: [],
    dataRefs: [],
  };
}

/** Three roles, two competencies, and the given lesson folders. */
function tree(lessons: [string, ReturnType<typeof lesson>][]): string {
  const root = mkdtempSync(join(tmpdir(), "klopp-roles-"));
  dirs.push(root);
  put(root, "research/roles.json", [
    { id: "head-coach", title: "Head Coach" },
    { id: "set-piece-coach", title: "Set-piece Coach" },
    { id: "sporting-director", title: "Sporting Director" },
  ]);
  put(root, "research/competencies.json", [
    { id: "match-reading", title: "Reading a match", domain: "game-knowledge" },
    { id: "squad-planning", title: "Planning a squad", domain: "strategy" },
  ]);
  for (const [dir, spec] of lessons) put(root, `${dir}/lesson.json`, spec);
  return root;
}

const A = "content/tracks/t01-the-game/part-a/one";
const B = "content/tracks/t01-the-game/part-a/two";
const FX = "content/_fixtures/fx-one";

describe("buildReport", () => {
  it("lists a role with its lessons by status and every other role with none", () => {
    const root = tree([
      [A, lesson("one", "shipped", ["head-coach"], ["match-reading"])],
      [B, lesson("two", "draft", ["head-coach"], [])],
    ]);
    expect(main(["--root", root])).toBe(0);
    const report = JSON.parse(readFileSync(join(root, "docs/reports/role-coverage.json"), "utf8"));
    const coach = report.roles.find((r: { id: string }) => r.id === "head-coach");
    expect(coach.lessons).toEqual({ shipped: ["one"], shippable: [], review: [], draft: ["two"] });
    const others = report.roles.filter((r: { id: string }) => r.id !== "head-coach");
    expect(others).toHaveLength(2);
    for (const r of others) {
      expect(r.lessons).toEqual({ shipped: [], shippable: [], review: [], draft: [] });
    }
    const skill = report.competencies.find((c: { id: string }) => c.id === "match-reading");
    expect(skill.lessons.shipped).toEqual(["one"]);
  });

  it("excludes fixtures and counts them", () => {
    const root = tree([
      [A, lesson("one", "shipped", ["head-coach"], [])],
      [FX, lesson("fx-one", "draft", ["head-coach", "set-piece-coach"], ["match-reading"])],
    ]);
    main(["--root", root]);
    const report = JSON.parse(readFileSync(join(root, "docs/reports/role-coverage.json"), "utf8"));
    expect(report.fixturesExcluded).toBe(1);
    expect(report.schemaVersion).toBe(1);
    const flat = JSON.stringify(report.roles) + JSON.stringify(report.competencies);
    expect(flat).not.toContain("fx-one");
    expect(readFileSync(join(root, "docs/reports/role-coverage.md"), "utf8")).toContain(
      "Fixture lessons left out: 1",
    );
  });

  it("gives every role and competency, in file order, for an empty tree", () => {
    const root = tree([]);
    main(["--root", root]);
    const report = JSON.parse(readFileSync(join(root, "docs/reports/role-coverage.json"), "utf8"));
    expect(report.roles.map((r: { id: string }) => r.id)).toEqual([
      "head-coach",
      "set-piece-coach",
      "sporting-director",
    ]);
    expect(report.competencies).toHaveLength(2);
    expect(report.fixturesExcluded).toBe(0);
  });

  it("shows the lessons in the Markdown view and plain words for none", () => {
    const root = tree([[A, lesson("one", "shippable", ["head-coach"], [])]]);
    main(["--root", root]);
    const md = readFileSync(join(root, "docs/reports/role-coverage.md"), "utf8");
    expect(md).toContain("| Head Coach | head-coach |");
    expect(md).toContain("one");
    expect(md).toContain("none");
    expect(md.endsWith("\n")).toBe(true);
  });

  it("ignores unknown role ids and lessons with an invalid spec", () => {
    const root = tree([
      [A, lesson("one", "shipped", ["no-such-role"], [])],
      [B, { ...lesson("two", "shipped", ["head-coach"], []), steps: [] }],
    ]);
    const report = buildReport([{ id: "head-coach", title: "Head Coach" }], [], [], 0);
    expect(report.roles[0]?.lessons.shipped).toEqual([]);
    expect(main(["--root", root])).toBe(0);
  });
});

describe("renderMarkdown", () => {
  it("is stable for the same report", () => {
    const report = buildReport([{ id: "a-role", title: "A role" }], [], [], 0);
    expect(renderMarkdown(report)).toBe(renderMarkdown(report));
  });
});

describe("--check", () => {
  it("exits 0 on a fresh report and 1 after one character changes", () => {
    const root = tree([[A, lesson("one", "shipped", ["head-coach"], [])]]);
    expect(main(["--root", root, "--check"])).toBe(1);
    expect(main(["--root", root])).toBe(0);
    expect(main(["--root", root, "--check"])).toBe(0);
    const md = join(root, "docs/reports/role-coverage.md");
    writeFileSync(md, `${readFileSync(md, "utf8")}x`);
    expect(main(["--root", root, "--check"])).toBe(1);
    expect(main(["--root", root])).toBe(0);
    const json = join(root, "docs/reports/role-coverage.json");
    writeFileSync(json, readFileSync(json, "utf8").replace("head-coach", "head-coachX"));
    expect(main(["--root", root, "--check"])).toBe(1);
  });

  it("bad arguments exit 2", () => {
    expect(main(["--bogus"])).toBe(2);
  });
});

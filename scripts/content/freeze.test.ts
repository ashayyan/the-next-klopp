// Behaviour tests for the frozen-id lock generator (CONT-06) on temporary content trees.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildLock, main, renderLock } from "./freeze.ts";

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

function tree(): string {
  const root = mkdtempSync(join(tmpdir(), "klopp-freeze-"));
  dirs.push(root);
  return root;
}

function put(root: string, rel: string, body: unknown): void {
  const full = join(root, rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, typeof body === "string" ? body : JSON.stringify(body));
}

function spec(id: string, status: string, extra: Record<string, unknown> = {}) {
  return {
    id,
    status,
    steps: [
      { id: "s-one", stage: "hook", dataRefs: [] },
      { id: "s-two", stage: "see", dataRefs: ["wyscout/v1-aaa/b.json"] },
    ],
    quiz: [{ id: "q-one" }, { id: "q-two" }],
    dataRefs: ["wyscout/v1-aaa/a.json", "wyscout/v1-aaa/b.json"],
    ...extra,
  };
}

describe("buildLock", () => {
  it("freezes shipped lessons only, never drafts or fixtures", () => {
    const root = tree();
    put(root, "content/tracks/t01-the-game/part-a/one/lesson.json", spec("one", "shipped"));
    put(root, "content/tracks/t01-the-game/part-a/two/lesson.json", spec("two", "draft"));
    put(root, "content/tracks/t01-the-game/part-a/three/lesson.json", spec("three", "shippable"));
    put(root, "content/_fixtures/fx-one/lesson.json", spec("fx-one", "shipped"));
    const lock = buildLock(root);
    expect(Object.keys(lock.lessons)).toEqual(["one"]);
    expect(lock.lessons.one).toEqual({
      steps: ["s-one", "s-two"],
      quiz: ["q-one", "q-two"],
      dataRefs: ["wyscout/v1-aaa/a.json", "wyscout/v1-aaa/b.json"],
    });
  });

  it("includes step data refs that the lesson list lacks, sorted and unique", () => {
    const root = tree();
    put(
      root,
      "content/tracks/t01-the-game/part-a/one/lesson.json",
      spec("one", "shipped", { dataRefs: ["wyscout/v1-aaa/z.json"] }),
    );
    expect(buildLock(root).lessons.one?.dataRefs).toEqual([
      "wyscout/v1-aaa/b.json",
      "wyscout/v1-aaa/z.json",
    ]);
  });

  it("sorts lessons by id and gives the same text on every run", () => {
    const root = tree();
    put(root, "content/tracks/t01-the-game/part-a/b/lesson.json", spec("zeta", "shipped"));
    put(root, "content/tracks/t01-the-game/part-a/a/lesson.json", spec("alpha", "shipped"));
    const first = renderLock(buildLock(root));
    expect(Object.keys(JSON.parse(first).lessons)).toEqual(["alpha", "zeta"]);
    expect(renderLock(buildLock(root))).toBe(first);
    expect(first.endsWith("}\n")).toBe(true);
    expect(first).not.toContain("\r");
  });

  it("gives an empty lock for a tree without lessons", () => {
    expect(buildLock(tree())).toEqual({ schemaVersion: 1, lessons: {} });
  });
});

describe("buildLock placement and role cards (D-25)", () => {
  const placement = (status: string) => ({
    status,
    parts: [
      { id: "the-game", items: [{ id: "i-one" }, { id: "i-two" }] },
      { id: "the-pitch", items: [{ id: "i-three" }] },
    ],
  });
  const cards = (status: string) => ({
    status,
    roles: [{ id: "sporting-director" }, { id: "head-coach" }],
  });

  it("freezes the ids of shipped placement and role card files", () => {
    const root = tree();
    put(root, "content/placement/placement.json", placement("shipped"));
    put(root, "content/roles/role-cards.json", cards("shipped"));
    const lock = buildLock(root);
    expect(lock.placement).toEqual({
      parts: ["the-game", "the-pitch"],
      items: ["i-one", "i-two", "i-three"],
    });
    expect(lock.roleCards).toEqual(["sporting-director", "head-coach"]);
  });

  it("adds nothing for draft files or missing files", () => {
    const root = tree();
    put(root, "content/placement/placement.json", placement("draft"));
    const lock = buildLock(root);
    expect(lock).toEqual({ schemaVersion: 1, lessons: {} });
    expect("placement" in lock).toBe(false);
    expect("roleCards" in lock).toBe(false);
  });

  it("keeps the frozen ids of a shipped file that goes back to draft (ADR 0018)", () => {
    const root = tree();
    put(root, "content/placement/placement.json", placement("shipped"));
    put(root, "content/roles/role-cards.json", cards("shipped"));
    expect(main(["--root", root])).toBe(0);
    const frozen = readFileSync(join(root, "content", "frozen.lock.json"), "utf8");
    put(root, "content/placement/placement.json", placement("draft"));
    put(root, "content/roles/role-cards.json", cards("draft"));
    const lock = buildLock(root);
    expect(lock.placement).toEqual({
      parts: ["the-game", "the-pitch"],
      items: ["i-one", "i-two", "i-three"],
    });
    expect(lock.roleCards).toEqual(["sporting-director", "head-coach"]);
    expect(main(["--root", root, "--check"])).toBe(0);
    expect(readFileSync(join(root, "content", "frozen.lock.json"), "utf8")).toBe(frozen);
  });

  it("freezes the course ids of a shipped PFSA list only, and keeps them as a draft (ADR 0020)", () => {
    const list = (status: string) => ({
      status,
      courses: [{ id: "level-2-talent-identification" }, { id: "level-2-data-analysis" }],
    });
    const root = tree();
    put(root, "content/pfsa/pfsa.json", list("draft"));
    expect("pfsa" in buildLock(root)).toBe(false);
    put(root, "content/pfsa/pfsa.json", list("shipped"));
    expect(buildLock(root).pfsa).toEqual([
      "level-2-talent-identification",
      "level-2-data-analysis",
    ]);
    expect(main(["--root", root])).toBe(0);
    put(root, "content/pfsa/pfsa.json", list("draft"));
    expect(buildLock(root).pfsa).toEqual([
      "level-2-talent-identification",
      "level-2-data-analysis",
    ]);
    expect(main(["--root", root, "--check"])).toBe(0);
  });

  it("gives the same text on a second run and --check agrees", () => {
    const root = tree();
    put(root, "content/placement/placement.json", placement("shipped"));
    put(root, "content/roles/role-cards.json", cards("shipped"));
    expect(main(["--root", root])).toBe(0);
    const first = readFileSync(join(root, "content", "frozen.lock.json"), "utf8");
    expect(main(["--root", root])).toBe(0);
    expect(readFileSync(join(root, "content", "frozen.lock.json"), "utf8")).toBe(first);
    expect(main(["--root", root, "--check"])).toBe(0);
  });

  it("--check exits 1 when shipped placement has no frozen ids yet", () => {
    const root = tree();
    put(root, "content/frozen.lock.json", renderLock({ schemaVersion: 1, lessons: {} }));
    put(root, "content/placement/placement.json", placement("shipped"));
    expect(main(["--root", root, "--check"])).toBe(1);
  });

  it("reports a placement file that is not JSON and exits 1", () => {
    const root = tree();
    put(root, "content/placement/placement.json", "{ nope");
    expect(main(["--root", root])).toBe(1);
  });
});

describe("buildLock Watch Gym missions (08-15, D-26)", () => {
  const mission = (id: string, status: string, questions: string[] = ["q-a", "q-b"]) => ({
    id,
    status,
    questions: questions.map((q) => ({ id: q })),
  });

  it("freezes the mission id and question ids of shipped missions only, never drafts or fixtures", () => {
    const root = tree();
    put(
      root,
      "content/watch-gym/level-1/wg1-two/mission.json",
      mission("wg1-two", "shipped", ["q-z"]),
    );
    put(root, "content/watch-gym/level-1/wg1-one/mission.json", mission("wg1-one", "shipped"));
    put(root, "content/watch-gym/level-1/wg1-draft/mission.json", mission("wg1-draft", "draft"));
    put(
      root,
      "content/watch-gym/level-1/wg1-ready/mission.json",
      mission("wg1-ready", "shippable"),
    );
    put(
      root,
      "content/_fixtures/watch-gym/level-1/fx-wg/mission.json",
      mission("fx-wg", "shipped"),
    );
    const lock = buildLock(root);
    expect(lock.missions).toEqual({ "wg1-one": ["q-a", "q-b"], "wg1-two": ["q-z"] });
    expect(Object.keys(lock.missions ?? {})).toEqual(["wg1-one", "wg1-two"]);
  });

  it("adds no section when no mission is shipped", () => {
    const root = tree();
    put(root, "content/watch-gym/level-1/wg1-draft/mission.json", mission("wg1-draft", "draft"));
    const lock = buildLock(root);
    expect("missions" in lock).toBe(false);
    expect(lock).toEqual({ schemaVersion: 1, lessons: {} });
  });

  it("keeps the frozen ids of a shipped mission that goes back to draft (ADR 0018)", () => {
    const root = tree();
    put(root, "content/watch-gym/level-1/wg1-one/mission.json", mission("wg1-one", "shipped"));
    expect(main(["--root", root])).toBe(0);
    const frozen = readFileSync(join(root, "content", "frozen.lock.json"), "utf8");
    put(root, "content/watch-gym/level-1/wg1-one/mission.json", mission("wg1-one", "draft"));
    expect(buildLock(root).missions).toEqual({ "wg1-one": ["q-a", "q-b"] });
    expect(main(["--root", root, "--check"])).toBe(0);
    expect(readFileSync(join(root, "content", "frozen.lock.json"), "utf8")).toBe(frozen);
  });

  it("gives the same text on a second run and --check agrees; --check fails when a mission ships without a fresh lock", () => {
    const root = tree();
    put(root, "content/watch-gym/level-1/wg1-one/mission.json", mission("wg1-one", "draft"));
    expect(main(["--root", root])).toBe(0);
    expect(main(["--root", root, "--check"])).toBe(0);
    put(root, "content/watch-gym/level-1/wg1-one/mission.json", mission("wg1-one", "shipped"));
    expect(main(["--root", root, "--check"])).toBe(1);
    expect(main(["--root", root])).toBe(0);
    expect(main(["--root", root, "--check"])).toBe(0);
    expect(renderLock(buildLock(root))).toBe(renderLock(buildLock(root)));
  });
});

describe("freeze CLI", () => {
  it("writes the lock and --check then agrees", () => {
    const root = tree();
    put(root, "content/tracks/t01-the-game/part-a/one/lesson.json", spec("one", "shipped"));
    expect(main(["--root", root])).toBe(0);
    const written = readFileSync(join(root, "content", "frozen.lock.json"), "utf8");
    expect(JSON.parse(written).lessons.one.steps).toEqual(["s-one", "s-two"]);
    expect(main(["--root", root, "--check"])).toBe(0);
  });

  it("--check exits 1 when a lesson ships without a fresh lock", () => {
    const root = tree();
    put(root, "content/frozen.lock.json", renderLock({ schemaVersion: 1, lessons: {} }));
    put(root, "content/tracks/t01-the-game/part-a/one/lesson.json", spec("one", "shipped"));
    expect(main(["--root", root, "--check"])).toBe(1);
  });

  it("reports a spec that is not JSON and exits 1", () => {
    const root = tree();
    put(root, "content/tracks/t01-the-game/part-a/one/lesson.json", "{ nope");
    expect(main(["--root", root])).toBe(1);
  });

  it("bad arguments exit 2", () => {
    expect(main(["--bogus"])).toBe(2);
  });
});

describe("freeze --check wiring (WR-06)", () => {
  it("runs in the required test job and in the pre-commit hook", () => {
    const ci = readFileSync(".github/workflows/ci.yml", "utf8").replace(/\r\n/g, "\n");
    const test = ci.slice(ci.indexOf("\n  test:"), ci.indexOf("\n  build:"));
    expect(test).toContain("- run: node scripts/content/freeze.ts --check");
    expect(readFileSync(".husky/pre-commit", "utf8")).toContain(
      "node scripts/content/freeze.ts --check",
    );
  });

  it("keeps the six required job keys", () => {
    const ci = readFileSync(".github/workflows/ci.yml", "utf8").replace(/\r\n/g, "\n");
    for (const key of ["lint", "typecheck", "test", "build", "guards", "windows-smoke"]) {
      expect(ci).toContain(`\n  ${key}:\n`);
    }
  });
});

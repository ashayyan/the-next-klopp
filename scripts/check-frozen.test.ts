// Behaviour tests for the frozen-id gate (CONT-06, T-05-09). Pure cases call findFrozenViolations;
// CLI cases run the script in a throwaway git repo.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  countEntries,
  type FrozenEntry,
  type FrozenLock,
  findFrozenViolations,
  gitShow,
  readSpecs,
  type SpecLite,
  specLite,
  type Tree,
} from "./check-frozen.ts";

const SCRIPT = resolve("scripts/check-frozen.ts");

function entry(over: Partial<FrozenEntry> = {}): FrozenEntry {
  return {
    steps: ["hook", "see", "touch"],
    quiz: ["q-a", "q-b"],
    dataRefs: ["wyscout/v1-aaa/scene.json"],
    ...over,
  };
}

function lock(lessons: Record<string, FrozenEntry>): FrozenLock {
  return { schemaVersion: 1, lessons };
}

function specs(
  ...list: { id: string; status?: string; entry: FrozenEntry }[]
): Map<string, SpecLite> {
  return new Map(
    list.map((s) => [s.id, { id: s.id, status: s.status ?? "shipped", entry: s.entry }]),
  );
}

describe("findFrozenViolations", () => {
  const base = lock({ one: entry() });

  it("passes when nothing changed", () => {
    expect(findFrozenViolations(base, base, specs({ id: "one", entry: entry() }))).toEqual([]);
  });

  it("passes additions: a new step, quiz item, data ref and lesson", () => {
    const grown = entry({
      steps: ["hook", "see", "touch", "connect"],
      quiz: ["q-a", "q-b", "q-c"],
      dataRefs: ["wyscout/v1-aaa/scene.json", "wyscout/v1-aaa/other.json"],
    });
    const head = lock({ one: grown, two: entry() });
    const all = specs({ id: "one", entry: grown }, { id: "two", entry: entry() });
    expect(findFrozenViolations(base, head, all)).toEqual([]);
  });

  it("passes when the base has no lock", () => {
    expect(
      findFrozenViolations(null, lock({ one: entry() }), specs({ id: "one", entry: entry() })),
    ).toEqual([]);
  });

  it("fails a removed step with the UI-SPEC wording", () => {
    const head = lock({ one: entry({ steps: ["hook", "touch"] }) });
    const found = findFrozenViolations(
      base,
      head,
      specs({ id: "one", entry: entry({ steps: ["hook", "touch"] }) }),
    );
    expect(found).toContain(
      "check-frozen: step “see” in lesson “one” was removed. Shipped ids and data versions are frozen; add a new id instead.",
    );
  });

  it("calls a step whose id changed at the same position renamed", () => {
    const changed = entry({ steps: ["hook", "see-it", "touch"] });
    const found = findFrozenViolations(
      base,
      lock({ one: changed }),
      specs({ id: "one", entry: changed }),
    );
    expect(found).toEqual([
      "check-frozen: step “see” in lesson “one” was renamed. Shipped ids and data versions are frozen; add a new id instead.",
    ]);
  });

  it("fails a removed quiz item", () => {
    const changed = entry({ quiz: ["q-a"] });
    const found = findFrozenViolations(
      base,
      lock({ one: changed }),
      specs({ id: "one", entry: changed }),
    );
    expect(found).toEqual([
      "check-frozen: quiz item “q-b” in lesson “one” was removed. Shipped ids and data versions are frozen; add a new id instead.",
    ]);
  });

  it("reports a data version change as changed from a to b", () => {
    const changed = entry({ dataRefs: ["wyscout/v2-bbb/scene.json"] });
    const found = findFrozenViolations(
      base,
      lock({ one: changed }),
      specs({ id: "one", entry: changed }),
    );
    expect(found).toEqual([
      "check-frozen: data ref “wyscout/v1-aaa/scene.json” in lesson “one” was changed from v1-aaa to v2-bbb. Shipped ids and data versions are frozen; add a new id instead.",
    ]);
  });

  it("fails a removed lesson", () => {
    const found = findFrozenViolations(base, lock({}), specs());
    expect(found).toEqual([
      "check-frozen: lesson “one” in lesson “one” was removed. Shipped ids and data versions are frozen; add a new id instead.",
    ]);
  });

  it("fails when the entry is dropped from the lock and the spec together", () => {
    expect(findFrozenViolations(base, lock({}), specs())).toHaveLength(1);
  });

  it("fails a lock entry whose lesson no longer exists in the specs", () => {
    const found = findFrozenViolations(base, base, specs());
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("lesson “one”");
  });

  it("fails a lock step that the spec no longer has, even if the lock is unchanged", () => {
    const found = findFrozenViolations(
      base,
      base,
      specs({ id: "one", entry: entry({ steps: ["hook", "touch"] }) }),
    );
    expect(found.some((l) => l.includes("step “see” in lesson “one” was removed"))).toBe(true);
  });

  it("fails a shipped lesson that is not in the lock", () => {
    const found = findFrozenViolations(
      base,
      base,
      specs({ id: "one", entry: entry() }, { id: "two", entry: entry() }),
    );
    expect(found).toEqual([
      "check-frozen: lesson “two” is shipped but not in content/frozen.lock.json. Run npm run content:freeze, then commit the lock.",
    ]);
  });

  it("lets a draft lesson stay out of the lock", () => {
    const all = specs(
      { id: "one", entry: entry() },
      { id: "two", status: "draft", entry: entry() },
    );
    expect(findFrozenViolations(base, base, all)).toEqual([]);
  });
});

describe("specLite and countEntries", () => {
  it("collects step and lesson data refs once, sorted", () => {
    const lite = specLite({
      id: "x",
      status: "shipped",
      steps: [
        { id: "a", dataRefs: ["d/v1-a/z.json"] },
        { id: "b", dataRefs: [] },
      ],
      quiz: [{ id: "q" }],
      dataRefs: ["d/v1-a/y.json", "d/v1-a/z.json"],
    });
    expect(lite?.entry).toEqual({
      steps: ["a", "b"],
      quiz: ["q"],
      dataRefs: ["d/v1-a/y.json", "d/v1-a/z.json"],
    });
  });

  it("returns null for a value without an id", () => {
    expect(specLite({ status: "shipped" })).toBeNull();
    expect(specLite(null)).toBeNull();
  });

  it("counts lessons, steps, quiz items and data refs", () => {
    expect(countEntries(lock({ one: entry() }))).toBe(1 + 3 + 2 + 1);
  });
});

describe("check-frozen CLI", () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });

  function git(cwd: string, args: string[]): string {
    const r = spawnSync(
      "git",
      [
        "-c",
        "user.name=t",
        "-c",
        "user.email=t@example.com",
        "-c",
        "commit.gpgsign=false",
        ...args,
      ],
      { cwd, encoding: "utf8" },
    );
    if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout;
  }

  function put(root: string, rel: string, body: unknown): void {
    const full = join(root, rel);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, typeof body === "string" ? body : `${JSON.stringify(body, null, 2)}\n`);
  }

  function lessonSpec(steps: string[]) {
    return {
      id: "one",
      status: "shipped",
      steps: steps.map((id) => ({ id, stage: "hook", dataRefs: [] })),
      quiz: [{ id: "q-a" }],
      dataRefs: [],
    };
  }

  function frozen(steps: string[]): FrozenLock {
    return lock({ one: { steps, quiz: ["q-a"], dataRefs: [] } });
  }

  const SPEC_PATH = "content/tracks/t01-the-game/part-a/one/lesson.json";

  /** A repo whose first commit ships lesson `one` with steps hook and see. */
  function repo(): string {
    const root = mkdtempSync(join(tmpdir(), "klopp-frozen-"));
    dirs.push(root);
    git(root, ["init", "-q"]);
    put(root, SPEC_PATH, lessonSpec(["hook", "see"]));
    put(root, "content/frozen.lock.json", frozen(["hook", "see"]));
    git(root, ["add", "-A"]);
    git(root, ["commit", "-q", "-m", "base"]);
    return root;
  }

  function run(cwd: string, args: string[]) {
    return spawnSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: "utf8" });
  }

  it("--base passes when a step was added", () => {
    const root = repo();
    put(root, SPEC_PATH, lessonSpec(["hook", "see", "connect"]));
    put(root, "content/frozen.lock.json", frozen(["hook", "see", "connect"]));
    git(root, ["add", "-A"]);
    git(root, ["commit", "-q", "-m", "grow"]);
    const r = run(root, ["--base", "HEAD~1"]);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain("check-frozen: 5 frozen entries unchanged.");
  });

  it("--base fails when a commit drops a frozen step from the spec and the lock", () => {
    const root = repo();
    put(root, SPEC_PATH, lessonSpec(["hook"]));
    put(root, "content/frozen.lock.json", frozen(["hook"]));
    git(root, ["add", "-A"]);
    git(root, ["commit", "-q", "-m", "drop"]);
    const r = run(root, ["--base", "HEAD~1"]);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain(
      "check-frozen: step “see” in lesson “one” was removed. Shipped ids and data versions are frozen; add a new id instead.",
    );
  });

  it("--base fails when the spec changes but the lock keeps the old id", () => {
    const root = repo();
    put(root, SPEC_PATH, lessonSpec(["hook", "see-it"]));
    git(root, ["add", "-A"]);
    git(root, ["commit", "-q", "-m", "rename in spec only"]);
    const r = run(root, ["--base", "HEAD~1"]);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("step “see” in lesson “one” was renamed");
  });

  it("--base passes when the base has no lock", () => {
    const root = mkdtempSync(join(tmpdir(), "klopp-frozen-"));
    dirs.push(root);
    git(root, ["init", "-q"]);
    put(root, "README.txt", "x");
    git(root, ["add", "-A"]);
    git(root, ["commit", "-q", "-m", "base"]);
    put(root, SPEC_PATH, lessonSpec(["hook", "see"]));
    put(root, "content/frozen.lock.json", frozen(["hook", "see"]));
    git(root, ["add", "-A"]);
    git(root, ["commit", "-q", "-m", "first lock"]);
    expect(run(root, ["--base", "HEAD~1"]).status).toBe(0);
  });

  it("an all-zero base exits 0 with a note", () => {
    const r = run(repo(), ["--base", "0000000000000000000000000000000000000000"]);
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/first push/);
  });

  it("an unknown ref exits 2", () => {
    expect(run(repo(), ["--base", "no-such-ref"]).status).toBe(2);
  });

  it("bad arguments exit 2", () => {
    expect(run(repo(), []).status).toBe(2);
    expect(run(repo(), ["--base"]).status).toBe(2);
  });

  it("--staged passes with nothing staged", () => {
    expect(run(repo(), ["--staged"]).status).toBe(0);
  });

  it("--staged fails on a staged removal and reads the index, not the work tree", () => {
    const root = repo();
    put(root, SPEC_PATH, lessonSpec(["hook"]));
    put(root, "content/frozen.lock.json", frozen(["hook"]));
    git(root, ["add", "-A"]);
    // Restore the work tree: the staged change must still fail.
    put(root, SPEC_PATH, lessonSpec(["hook", "see"]));
    put(root, "content/frozen.lock.json", frozen(["hook", "see"]));
    const r = run(root, ["--staged"]);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("step “see” in lesson “one” was removed");
  });

  it("--staged passes in a repo with no commit yet", () => {
    const root = mkdtempSync(join(tmpdir(), "klopp-frozen-"));
    dirs.push(root);
    git(root, ["init", "-q"]);
    expect(run(root, ["--staged"]).status).toBe(0);
  });
});

describe("gitShow (IN-03)", () => {
  const fake =
    (status: number, stderr: string, stdout = "") =>
    () => ({ status, stdout, stderr });

  it("returns the file, or null only when git says the path is not there", () => {
    expect(gitShow("HEAD:a.json", fake(0, "", "{}"))).toBe("{}");
    expect(gitShow("HEAD:a.json", fake(128, "fatal: path 'a.json' does not exist in 'HEAD'"))).toBe(
      null,
    );
    expect(
      gitShow(":a.json", fake(128, "fatal: path 'a.json' exists on disk, but not in the index")),
    ).toBe(null);
  });

  it("throws on any other git failure instead of reading it as nothing frozen", () => {
    expect(() => gitShow("HEAD:a.json", fake(128, "fatal: not a git repository"))).toThrow(
      /git show HEAD:a.json failed: fatal: not a git repository/,
    );
    expect(() => gitShow("HEAD:a.json", fake(1, ""))).toThrow(/exit 1/);
  });

  it("reads null for a real missing path in this repository", () => {
    expect(gitShow("HEAD:content/no-such-file.json")).toBe(null);
  });
});

describe("readSpecs (WR-10)", () => {
  const spec = (id: string) =>
    JSON.stringify({ id, status: "shipped", steps: [{ id: "hook", dataRefs: [] }], quiz: [] });
  const tree = (files: Record<string, string>): Tree => ({
    read: (path) => files[path] ?? null,
    lessonSpecPaths: () => Object.keys(files),
  });

  it("keeps one spec per id and reports a second spec file with the same id", () => {
    const out = readSpecs(
      tree({
        "content/tracks/t01-the-game/part-a/one/lesson.json": spec("one"),
        "content/tracks/t01-the-game/part-b/zz-shadow/lesson.json": spec("one"),
        "content/tracks/t01-the-game/part-a/two/lesson.json": spec("two"),
      }),
    );
    expect([...out.specs.keys()].sort()).toEqual(["one", "two"]);
    expect(out.duplicates).toEqual([
      expect.stringContaining(
        "“one” is used by both content/tracks/t01-the-game/part-a/one/lesson.json and content/tracks/t01-the-game/part-b/zz-shadow/lesson.json",
      ),
    ]);
  });

  it("reports nothing when every id is unique", () => {
    expect(
      readSpecs(tree({ "content/tracks/a/b/one/lesson.json": spec("one") })).duplicates,
    ).toEqual([]);
  });
});

describe("check-frozen wiring", () => {
  it("is dependency-free: no import outside node:", () => {
    const source = readFileSync(SCRIPT, "utf8");
    const imports = [...source.matchAll(/^import .* from "([^"]+)";$/gm)].map((m) => m[1]);
    expect(imports.every((spec) => spec?.startsWith("node:"))).toBe(true);
    expect(source).not.toContain("zod");
  });

  it("runs in the guards job with the base passed through env, and in the pre-commit hook", () => {
    const ci = readFileSync(".github/workflows/ci.yml", "utf8");
    const guards = ci.slice(ci.indexOf("\n  guards:"), ci.indexOf("\n  windows-smoke:"));
    expect(guards).toContain('run: node scripts/check-frozen.ts --base "$BASE"');
    expect(guards).not.toMatch(/run:.*check-frozen.*\$\{\{/);
    expect(readFileSync(".husky/pre-commit", "utf8")).toContain(
      "node scripts/check-frozen.ts --staged",
    );
  });
});

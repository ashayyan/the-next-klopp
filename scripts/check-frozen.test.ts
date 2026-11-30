// Behaviour tests for the frozen-id gate (CONT-06, T-05-09). Pure cases call findFrozenViolations;
// CLI cases run the script in a throwaway git repo.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  chaptersLite,
  contentLite,
  countEntries,
  type FrozenEntry,
  type FrozenLock,
  findFrozenViolations,
  gitShow,
  missionLite,
  parseLock,
  pfsaLite,
  placementLite,
  readSpecs,
  roleCardsLite,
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

describe("placement and role card ids (D-25)", () => {
  const frozenPlacement = {
    parts: ["the-game", "the-pitch"],
    items: ["i-one", "i-two", "i-three"],
  };
  const frozenCards = ["sporting-director", "head-coach"];
  const base = {
    ...lock({ one: entry() }),
    placement: frozenPlacement,
    roleCards: frozenCards,
  };
  const all = specs({ id: "one", entry: entry() });
  const content = { placement: frozenPlacement, roleCards: frozenCards };
  const line = (kind: string, id: string) =>
    `frozen: ${kind} id “${id}” was removed or renamed. Shipped ids only grow; restore it.`;

  it("passes when nothing changed", () => {
    expect(findFrozenViolations(base, base, all, content)).toEqual([]);
  });

  it("passes added parts, items and role cards", () => {
    const grown = {
      placement: {
        parts: [...frozenPlacement.parts, "the-ball"],
        items: [...frozenPlacement.items, "i-four"],
      },
      roleCards: [...frozenCards, "analyst"],
    };
    const head = { ...lock({ one: entry() }), ...grown };
    expect(findFrozenViolations(base, head, all, grown)).toEqual([]);
  });

  it("passes when the base has no placement or role cards yet", () => {
    expect(findFrozenViolations(lock({ one: entry() }), base, all, content)).toEqual([]);
  });

  it("fails a removed placement item with one line naming the id", () => {
    const gone = {
      ...content,
      placement: { ...frozenPlacement, items: ["i-one", "i-three"] },
    };
    const head = { ...lock({ one: entry() }), ...gone };
    expect(findFrozenViolations(base, head, all, gone)).toEqual([line("placement item", "i-two")]);
  });

  it("fails a renamed placement part", () => {
    const renamed = {
      ...content,
      placement: { ...frozenPlacement, parts: ["the-game", "pitches"] },
    };
    const head = { ...lock({ one: entry() }), ...renamed };
    expect(findFrozenViolations(base, head, all, renamed)).toEqual([
      line("placement part", "the-pitch"),
    ]);
  });

  it("fails a removed role card", () => {
    const gone = { ...content, roleCards: ["sporting-director"] };
    const head = { ...lock({ one: entry() }), ...gone };
    expect(findFrozenViolations(base, head, all, gone)).toEqual([line("role card", "head-coach")]);
  });

  it("fails when the head lock drops the whole placement section", () => {
    const head = { ...lock({ one: entry() }), roleCards: frozenCards };
    const found = findFrozenViolations(base, head, all, {
      placement: null,
      roleCards: frozenCards,
    });
    expect(found).toContain(line("placement item", "i-one"));
    expect(found).toContain(line("placement part", "the-game"));
  });

  it("fails an id that is in the lock but no longer in the content file", () => {
    const trimmed = {
      ...content,
      placement: { ...frozenPlacement, items: ["i-one", "i-two"] },
    };
    expect(findFrozenViolations(base, base, all, trimmed)).toEqual([
      line("placement item", "i-three"),
    ]);
  });

  it("fails shipped placement or role cards that are not in the lock", () => {
    const found = findFrozenViolations(null, lock({ one: entry() }), all, content);
    expect(found).toHaveLength(2);
    expect(
      found.some((l) => l.includes("placement") && l.includes("content/frozen.lock.json")),
    ).toBe(true);
    expect(
      found.some((l) => l.includes("role cards") && l.includes("content/frozen.lock.json")),
    ).toBe(true);
  });

  it("keeps the ids of a shipped file that goes back to draft frozen (ADR 0018)", () => {
    const draft = { ...content, placementShipped: false, roleCardsShipped: false };
    // The lock keeps the ids and the draft file still holds them: nothing to report.
    expect(findFrozenViolations(base, base, all, draft)).toEqual([]);
    // A draft may not drop a frozen id either.
    const trimmed = {
      ...draft,
      placement: { ...frozenPlacement, items: ["i-one", "i-two"] },
    };
    expect(findFrozenViolations(base, base, all, trimmed)).toEqual([
      line("placement item", "i-three"),
    ]);
    // Dropping the section from the lock while the file is a draft still fails.
    const head = { ...lock({ one: entry() }), roleCards: frozenCards };
    expect(findFrozenViolations(base, head, all, draft)).toContain(line("placement item", "i-one"));
    // A draft that was never frozen needs no lock entry.
    expect(findFrozenViolations(null, lock({ one: entry() }), all, draft)).toEqual([]);
  });

  it("does not look at the content files when none are given", () => {
    expect(findFrozenViolations(base, base, all)).toEqual([]);
  });
});

describe("PFSA course ids (ADR 0020)", () => {
  const courses = ["level-2-talent-identification", "level-2-data-analysis"];
  const base = { ...lock({ one: entry() }), pfsa: courses };
  const all = specs({ id: "one", entry: entry() });
  const content = { placement: null, roleCards: null, pfsa: courses, pfsaShipped: true };
  const line = (id: string) =>
    `frozen: PFSA course id “${id}” was removed or renamed. Shipped ids only grow; restore it.`;

  it("passes when nothing changed, and an added course", () => {
    expect(findFrozenViolations(base, base, all, content)).toEqual([]);
    const grown = { ...content, pfsa: [...courses, "level-3-advanced-reporting"] };
    const head = { ...lock({ one: entry() }), pfsa: grown.pfsa };
    expect(findFrozenViolations(base, head, all, grown)).toEqual([]);
  });

  it("fails a removed or renamed course id, in the lock or in the file", () => {
    const head = { ...lock({ one: entry() }), pfsa: [courses[0] as string] };
    expect(findFrozenViolations(base, head, all, { ...content, pfsa: head.pfsa })).toEqual([
      line("level-2-data-analysis"),
    ]);
    const renamed = { ...content, pfsa: [courses[0] as string, "level-2-data"] };
    expect(findFrozenViolations(base, base, all, renamed)).toEqual([line("level-2-data-analysis")]);
  });

  it("fails a shipped list that is not in the lock, and keeps a frozen list frozen as a draft", () => {
    const found = findFrozenViolations(null, lock({ one: entry() }), all, content);
    expect(found).toEqual([
      "check-frozen: the PFSA course list is shipped but its course ids are not in content/frozen.lock.json. Run npm run content:freeze, then commit the lock.",
    ]);
    const draft = { ...content, pfsaShipped: false };
    // A draft that was never frozen needs no lock entry (today's list).
    expect(findFrozenViolations(null, lock({ one: entry() }), all, draft)).toEqual([]);
    // A frozen list that goes back to draft may not drop an id, nor drop the section.
    expect(
      findFrozenViolations(base, base, all, { ...draft, pfsa: [courses[0] as string] }),
    ).toEqual([line("level-2-data-analysis")]);
    expect(findFrozenViolations(base, lock({ one: entry() }), all, draft)).toContain(
      line("level-2-talent-identification"),
    );
  });

  it("reads a lock with a PFSA section, and pfsaLite reads course ids in file order", () => {
    const parsed = parseLock(JSON.stringify(base));
    expect(parsed.pfsa).toEqual(courses);
    expect(pfsaLite({ status: "shipped", courses: [{ id: "a" }, { id: "b" }] })).toEqual({
      status: "shipped",
      ids: ["a", "b"],
    });
    expect(pfsaLite(null)).toBeNull();
  });
});

describe("placementLite, roleCardsLite and contentLite", () => {
  it("reads part ids and item ids in file order", () => {
    const lite = placementLite({
      status: "shipped",
      parts: [
        { id: "p1", items: [{ id: "a" }, { id: "b" }] },
        { id: "p2", items: [{ id: "c" }] },
      ],
    });
    expect(lite).toEqual({ status: "shipped", parts: ["p1", "p2"], items: ["a", "b", "c"] });
  });

  it("reads role card ids", () => {
    expect(roleCardsLite({ status: "shipped", roles: [{ id: "x" }, { id: "y" }] })).toEqual({
      status: "shipped",
      ids: ["x", "y"],
    });
  });

  it("returns null for a value that is not an object", () => {
    expect(placementLite(null)).toBeNull();
    expect(roleCardsLite("x")).toBeNull();
  });

  it("contentLite gives the ids of every file and says which are shipped", () => {
    const files: Record<string, string> = {
      "content/placement/placement.json": JSON.stringify({
        status: "shipped",
        parts: [{ id: "p1", items: [{ id: "a" }] }],
      }),
      "content/roles/role-cards.json": JSON.stringify({ status: "draft", roles: [{ id: "x" }] }),
      "content/pfsa/pfsa.json": JSON.stringify({ status: "draft", courses: [{ id: "c1" }] }),
    };
    const tree: Tree = { read: (p) => files[p] ?? null, lessonSpecPaths: () => [] };
    expect(contentLite(tree)).toEqual({
      placement: { parts: ["p1"], items: ["a"] },
      roleCards: ["x"],
      placementShipped: true,
      roleCardsShipped: false,
      pfsa: ["c1"],
      pfsaShipped: false,
      chapters: null,
    });
    expect(contentLite({ read: () => null })).toEqual({
      placement: null,
      roleCards: null,
      placementShipped: false,
      roleCardsShipped: false,
      pfsa: null,
      pfsaShipped: false,
      chapters: null,
    });
  });
});

describe("check-frozen CLI with placement ids", () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });

  function git(cwd: string, args: string[]): void {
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
  }

  function put(root: string, rel: string, body: unknown): void {
    const full = join(root, rel);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, `${JSON.stringify(body, null, 2)}\n`);
  }

  const placement = (items: string[]) => ({
    status: "shipped",
    parts: [{ id: "p1", items: items.map((id) => ({ id })) }],
  });
  const cards = (ids: string[]) => ({ status: "shipped", roles: ids.map((id) => ({ id })) });
  const lockFor = (items: string[], ids: string[]) => ({
    schemaVersion: 1,
    lessons: {},
    placement: { parts: ["p1"], items },
    roleCards: ids,
  });

  function repo(): string {
    const root = mkdtempSync(join(tmpdir(), "klopp-frozen-pl-"));
    dirs.push(root);
    git(root, ["init", "-q"]);
    put(root, "content/placement/placement.json", placement(["a", "b"]));
    put(root, "content/roles/role-cards.json", cards(["x", "y"]));
    put(root, "content/frozen.lock.json", lockFor(["a", "b"], ["x", "y"]));
    git(root, ["add", "-A"]);
    git(root, ["commit", "-q", "-m", "base"]);
    return root;
  }

  function run(cwd: string, args: string[]) {
    return spawnSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: "utf8" });
  }

  it("--base passes when an item and a card were added", () => {
    const root = repo();
    put(root, "content/placement/placement.json", placement(["a", "b", "c"]));
    put(root, "content/roles/role-cards.json", cards(["x", "y", "z"]));
    put(root, "content/frozen.lock.json", lockFor(["a", "b", "c"], ["x", "y", "z"]));
    git(root, ["add", "-A"]);
    git(root, ["commit", "-q", "-m", "grow"]);
    expect(run(root, ["--base", "HEAD~1"]).status).toBe(0);
  });

  it("--base fails when a commit drops a placement item from the file and the lock", () => {
    const root = repo();
    put(root, "content/placement/placement.json", placement(["a"]));
    put(root, "content/frozen.lock.json", lockFor(["a"], ["x", "y"]));
    git(root, ["add", "-A"]);
    git(root, ["commit", "-q", "-m", "drop"]);
    const r = run(root, ["--base", "HEAD~1"]);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain(
      "frozen: placement item id “b” was removed or renamed. Shipped ids only grow; restore it.",
    );
  });

  it("--staged fails on a renamed role card id", () => {
    const root = repo();
    put(root, "content/roles/role-cards.json", cards(["x", "y2"]));
    git(root, ["add", "-A"]);
    const r = run(root, ["--staged"]);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("frozen: role card id “y” was removed or renamed.");
  });
});

describe("Watch Gym mission ids (08-15, D-26, ADR 0018)", () => {
  const missions = { "wg1-one": ["q-a", "q-b"], "wg1-two": ["q-c"] };
  const base = { ...lock({ one: entry() }), missions };
  const all = specs({ id: "one", entry: entry() });
  const files = (status: string, map: Record<string, string[]> = missions) =>
    Object.fromEntries(
      Object.entries(map).map(([id, q]) => [id, { shipped: status === "shipped", questions: q }]),
    );
  const content = (status = "shipped", map: Record<string, string[]> = missions) => ({
    placement: null,
    roleCards: null,
    missions: files(status, map),
  });
  const removed = (id: string) =>
    `frozen: mission id “${id}” was removed or renamed. Shipped ids only grow; restore it.`;
  const removedQuestion = (q: string, id: string) =>
    `frozen: question id “${q}” of mission “${id}” was removed or renamed. Shipped ids only grow; restore it.`;

  it("passes when nothing changed, and an added mission and an added question", () => {
    expect(findFrozenViolations(base, base, all, content())).toEqual([]);
    const grown = { "wg1-one": ["q-a", "q-b", "q-new"], "wg1-two": ["q-c"], "wg1-three": ["q-d"] };
    const head = { ...lock({ one: entry() }), missions: grown };
    expect(findFrozenViolations(base, head, all, content("shipped", grown))).toEqual([]);
  });

  it("passes when the base has no missions yet", () => {
    expect(findFrozenViolations(lock({ one: entry() }), base, all, content())).toEqual([]);
  });

  it("fails a removed mission id and a removed or renamed question id, with one line each", () => {
    const head = { ...lock({ one: entry() }), missions: { "wg1-one": ["q-a"] } };
    expect(findFrozenViolations(base, head, all, content("shipped", head.missions))).toEqual([
      removedQuestion("q-b", "wg1-one"),
      removed("wg1-two"),
    ]);
    const renamed = { "wg1-one": ["q-a", "q-z"], "wg1-two": ["q-c"] };
    const lockRenamed = { ...lock({ one: entry() }), missions: renamed };
    expect(findFrozenViolations(base, lockRenamed, all, content("shipped", renamed))).toEqual([
      removedQuestion("q-b", "wg1-one"),
    ]);
  });

  it("fails when the head lock drops the whole missions section", () => {
    const found = findFrozenViolations(base, lock({ one: entry() }), all, content());
    expect(found).toContain(removed("wg1-one"));
    expect(found).toContain(removed("wg1-two"));
    // The files still ship both, so the lock is also missing them.
    expect(found.filter((l) => l.includes("is shipped but its ids are not in"))).toHaveLength(2);
  });

  it("fails an id that is in the lock but no longer in the mission files", () => {
    const now = { "wg1-one": ["q-a"] };
    expect(findFrozenViolations(base, base, all, content("shipped", now))).toEqual([
      removedQuestion("q-b", "wg1-one"),
      removed("wg1-two"),
    ]);
  });

  it("fails a shipped mission that is not in the lock, and lets a draft one stay out", () => {
    const found = findFrozenViolations(null, lock({ one: entry() }), all, content());
    expect(found).toEqual([
      "check-frozen: mission “wg1-one” is shipped but its ids are not in content/frozen.lock.json. Run npm run content:freeze, then commit the lock.",
      "check-frozen: mission “wg1-two” is shipped but its ids are not in content/frozen.lock.json. Run npm run content:freeze, then commit the lock.",
    ]);
    expect(findFrozenViolations(null, lock({ one: entry() }), all, content("draft"))).toEqual([]);
  });

  it("keeps the ids of a shipped mission that goes back to draft frozen", () => {
    expect(findFrozenViolations(base, base, all, content("draft"))).toEqual([]);
    expect(
      findFrozenViolations(
        base,
        base,
        all,
        content("draft", { "wg1-one": ["q-a"], "wg1-two": ["q-c"] }),
      ),
    ).toEqual([removedQuestion("q-b", "wg1-one")]);
  });

  it("leaves the missions alone when the tree cannot list them", () => {
    expect(findFrozenViolations(base, base, all, { placement: null, roleCards: null })).toEqual([]);
  });

  it("reads a lock with a missions section and counts its ids", () => {
    const parsed = parseLock(JSON.stringify(base));
    expect(parsed.missions).toEqual(missions);
    expect(countEntries(base)).toBe(countEntries(lock({ one: entry() })) + 2 + 3);
  });

  it("missionLite reads the id, status and question ids in file order", () => {
    expect(
      missionLite({ id: "m", status: "shipped", questions: [{ id: "a" }, { id: "b" }] }),
    ).toEqual({ id: "m", status: "shipped", questions: ["a", "b"] });
    expect(missionLite({ status: "shipped" })).toBeNull();
    expect(missionLite(null)).toBeNull();
  });

  it("contentLite lists the missions of a tree that can list them, and none when it cannot", () => {
    const text = (id: string, status: string) =>
      JSON.stringify({ id, status, questions: [{ id: `${id}-q` }] });
    const tree: Tree = {
      read: (p) =>
        ({
          "content/watch-gym/level-1/a/mission.json": text("a", "shipped"),
          "content/watch-gym/level-1/b/mission.json": text("b", "draft"),
        })[p] ?? null,
      lessonSpecPaths: () => [],
      missionPaths: () => [
        "content/watch-gym/level-1/b/mission.json",
        "content/watch-gym/level-1/a/mission.json",
      ],
    };
    expect(contentLite(tree).missions).toEqual({
      a: { shipped: true, questions: ["a-q"] },
      b: { shipped: false, questions: ["b-q"] },
    });
    expect("missions" in contentLite({ read: () => null })).toBe(false);
  });
});

describe("check-frozen CLI with mission ids", () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });

  function git(cwd: string, args: string[]): void {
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
  }

  function put(root: string, rel: string, body: unknown): void {
    const full = join(root, rel);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, `${JSON.stringify(body, null, 2)}\n`);
  }

  const mission = (id: string, questions: string[]) => ({
    id,
    status: "shipped",
    questions: questions.map((q) => ({ id: q })),
  });
  const lockFor = (map: Record<string, string[]>) => ({
    schemaVersion: 1,
    lessons: {},
    missions: map,
  });

  function repo(): string {
    const root = mkdtempSync(join(tmpdir(), "klopp-frozen-wg-"));
    dirs.push(root);
    git(root, ["init", "-q"]);
    put(root, "content/watch-gym/level-1/wg1-one/mission.json", mission("wg1-one", ["q-a", "q-b"]));
    put(root, "content/_fixtures/watch-gym/level-1/fx/mission.json", mission("fx", ["q-fx"]));
    put(root, "content/frozen.lock.json", lockFor({ "wg1-one": ["q-a", "q-b"] }));
    git(root, ["add", "-A"]);
    git(root, ["commit", "-q", "-m", "base"]);
    return root;
  }

  function run(cwd: string, args: string[]) {
    return spawnSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: "utf8" });
  }

  it("--base passes when a question and a mission were added, and ignores fixture missions", () => {
    const root = repo();
    put(
      root,
      "content/watch-gym/level-1/wg1-one/mission.json",
      mission("wg1-one", ["q-a", "q-b", "q-c"]),
    );
    put(root, "content/watch-gym/level-1/wg1-two/mission.json", mission("wg1-two", ["q-d"]));
    put(
      root,
      "content/frozen.lock.json",
      lockFor({ "wg1-one": ["q-a", "q-b", "q-c"], "wg1-two": ["q-d"] }),
    );
    git(root, ["add", "-A"]);
    git(root, ["commit", "-q", "-m", "grow"]);
    expect(run(root, ["--base", "HEAD~1"]).status).toBe(0);
  });

  it("--base fails when a commit drops a question from the mission and the lock", () => {
    const root = repo();
    put(root, "content/watch-gym/level-1/wg1-one/mission.json", mission("wg1-one", ["q-a"]));
    put(root, "content/frozen.lock.json", lockFor({ "wg1-one": ["q-a"] }));
    git(root, ["add", "-A"]);
    git(root, ["commit", "-q", "-m", "drop"]);
    const r = run(root, ["--base", "HEAD~1"]);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain(
      "frozen: question id “q-b” of mission “wg1-one” was removed or renamed. Shipped ids only grow; restore it.",
    );
  });

  it("--staged fails on a staged removal of a shipped mission", () => {
    const root = repo();
    git(root, ["rm", "-q", "content/watch-gym/level-1/wg1-one/mission.json"]);
    const r = run(root, ["--staged"]);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("frozen: mission id “wg1-one” was removed or renamed.");
  });
});

describe("Chapter ids (08-19, D-02, ADR 0018)", () => {
  const base = { ...lock({ one: entry() }), chapters: ["the-pitch", "the-ball"] };
  const all = specs({ id: "one", entry: entry() });
  const content = (chapters: string[] | null) => ({
    placement: null,
    roleCards: null,
    chapters,
  });
  const gone = (id: string) =>
    `check-frozen: Chapter “${id}” was shipped and its id is frozen. Restore it; shipped ids never go away.`;

  it("passes when nothing changed, and an added chapter", () => {
    expect(findFrozenViolations(base, base, all, content(["the-pitch", "the-ball"]))).toEqual([]);
    const grown = { ...lock({ one: entry() }), chapters: ["the-pitch", "the-ball", "the-run"] };
    expect(
      findFrozenViolations(base, grown, all, content(["the-pitch", "the-ball", "the-run"])),
    ).toEqual([]);
  });

  it("passes when the base has no chapters yet", () => {
    const head = { ...lock({ one: entry() }), chapters: ["the-pitch"] };
    expect(findFrozenViolations(lock({ one: entry() }), head, all, content(["the-pitch"]))).toEqual(
      [],
    );
  });

  it("fails a removed chapter id, with one line", () => {
    const head = { ...lock({ one: entry() }), chapters: ["the-pitch"] };
    expect(findFrozenViolations(base, head, all, content(["the-pitch"]))).toEqual([
      gone("the-ball"),
    ]);
  });

  it("fails when the head lock drops the whole chapters section", () => {
    expect(findFrozenViolations(base, lock({ one: entry() }), all, content(["the-pitch"]))).toEqual(
      [gone("the-pitch"), gone("the-ball")],
    );
  });

  it("fails a chapter id that is in the lock but no longer in the chapters file", () => {
    expect(findFrozenViolations(base, base, all, content(["the-pitch"]))).toEqual([
      gone("the-ball"),
    ]);
    expect(findFrozenViolations(base, base, all, content(null))).toEqual([
      gone("the-pitch"),
      gone("the-ball"),
    ]);
  });

  it("leaves the chapters alone when the tree is not read for them", () => {
    expect(findFrozenViolations(base, base, all, { placement: null, roleCards: null })).toEqual([]);
  });

  it("reads a lock with a chapters section and counts its ids", () => {
    const parsed = parseLock(JSON.stringify(base));
    expect(parsed.chapters).toEqual(["the-pitch", "the-ball"]);
    expect(countEntries(parsed)).toBe(countEntries(lock({ one: entry() })) + 2);
  });

  it("chaptersLite reads the chapter ids in file order, and contentLite reads them from the tree", () => {
    expect(chaptersLite({ chapters: [{ id: "a" }, { id: "b" }, {}] })).toEqual(["a", "b"]);
    expect(chaptersLite(null)).toBeNull();
    const text = JSON.stringify({ chapters: [{ id: "the-pitch" }] });
    const tree = {
      read: (path: string) => (path === "content/tracks/t01-the-game/chapters.json" ? text : null),
    };
    expect(contentLite(tree).chapters).toEqual(["the-pitch"]);
    expect(contentLite({ read: () => null }).chapters).toBeNull();
  });
});

describe("check-frozen CLI with chapter ids", () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });

  function git(cwd: string, args: string[]): void {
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
  }

  function put(root: string, rel: string, body: unknown): void {
    const full = join(root, rel);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, `${JSON.stringify(body, null, 2)}\n`);
  }

  const CHAPTERS = "content/tracks/t01-the-game/chapters.json";
  const chaptersFile = (...ids: string[]) => ({ chapters: ids.map((id) => ({ id })) });
  const lockFor = (ids: string[]) => ({ schemaVersion: 1, lessons: {}, chapters: ids });

  function repo(): string {
    const root = mkdtempSync(join(tmpdir(), "klopp-frozen-ch-"));
    dirs.push(root);
    git(root, ["init", "-q"]);
    put(root, CHAPTERS, chaptersFile("the-pitch", "the-ball"));
    put(root, "content/frozen.lock.json", lockFor(["the-pitch", "the-ball"]));
    git(root, ["add", "-A"]);
    git(root, ["commit", "-q", "-m", "base"]);
    return root;
  }

  function run(cwd: string, args: string[]) {
    return spawnSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: "utf8" });
  }

  it("--base passes when a chapter was added", () => {
    const root = repo();
    put(root, CHAPTERS, chaptersFile("the-pitch", "the-ball", "the-run"));
    put(root, "content/frozen.lock.json", lockFor(["the-pitch", "the-ball", "the-run"]));
    git(root, ["add", "-A"]);
    git(root, ["commit", "-q", "-m", "grow"]);
    expect(run(root, ["--base", "HEAD~1"]).status).toBe(0);
  });

  it("--base fails when a commit drops a chapter from the file and the lock", () => {
    const root = repo();
    put(root, CHAPTERS, chaptersFile("the-pitch"));
    put(root, "content/frozen.lock.json", lockFor(["the-pitch"]));
    git(root, ["add", "-A"]);
    git(root, ["commit", "-q", "-m", "drop"]);
    const r = run(root, ["--base", "HEAD~1"]);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain(
      "Chapter “the-ball” was shipped and its id is frozen. Restore it; shipped ids never go away.",
    );
  });

  it("--staged fails on a staged removal of a shipped chapter", () => {
    const root = repo();
    put(root, CHAPTERS, chaptersFile("the-pitch"));
    git(root, ["add", "-A"]);
    const r = run(root, ["--staged"]);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("Chapter “the-ball” was shipped and its id is frozen.");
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

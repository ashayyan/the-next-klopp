// The generic fixture test: every folder under content/_fixtures/invalid/ is one failing lesson
// (or a set of lesson subfolders for a cross-lesson rule) plus expected.txt, the exact validator
// output lines. A folder may carry its own verification.json (next to each lesson), whats-new.json,
// glossary.json, placement.json, pfsa.json, role-cards.json, activities.json, chapters.json, mission.json and scene.json; without one the
// What’s new feed and the glossary are empty and there is no placement, PFSA, role-cards, activities, chapters or mission file. A new rule needs only a new folder.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  INVALID_FIXTURES_DIR,
  loadActivities,
  loadAuthoredSceneFile,
  loadChapters,
  loadContext,
  loadGlossary,
  loadLesson,
  loadMissionFile,
  loadPfsa,
  loadPlacement,
  loadRoleCards,
  loadSharedInputs,
  loadVerifications,
  loadWhatsNew,
} from "./context.ts";
import { parseLesson } from "./parse.ts";
import { formatIssue, RULES, runRules } from "./rules/index.ts";
import { extractSteps } from "./steps.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..");
const INVALID = join(ROOT, ...INVALID_FIXTURES_DIR.split("/"));

const folders = readdirSync(INVALID, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

/** Folder name before an optional `--<case>` suffix. */
const ruleOf = (folder: string) => folder.split("--")[0] ?? folder;

function lessonDirs(folder: string): string[] {
  const rel = `${INVALID_FIXTURES_DIR}/${folder}`;
  if (existsSync(join(INVALID, folder, "lesson.json"))) return [rel];
  return readdirSync(join(INVALID, folder), { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(INVALID, folder, d.name, "lesson.json")))
    .map((d) => `${rel}/${d.name}`)
    .sort();
}

const shared = loadSharedInputs(ROOT);

describe("invalid fixtures", () => {
  it("has a folder for every rule and a rule for every folder", () => {
    const ids = new Set(RULES.map((r) => r.id));
    expect(ids.size).toBe(RULES.length);
    expect(folders.map(ruleOf).filter((r) => !ids.has(r))).toEqual([]);
    expect([...ids].filter((id) => !folders.some((f) => ruleOf(f) === id))).toEqual([]);
  });

  for (const folder of folders) {
    it(`${folder} prints exactly expected.txt`, () => {
      const dirs = lessonDirs(folder);
      const lessons = dirs.map((dir) => loadLesson(ROOT, dir, true));
      expect(lessons.length).toBeGreaterThan(0);
      const verification = loadVerifications(ROOT, dirs);
      const whatsNew = loadWhatsNew(ROOT, `${INVALID_FIXTURES_DIR}/${folder}/whats-new.json`) ?? {
        file: "content/whats-new.json",
        text: "",
        data: { schemaVersion: 1 as const, entries: [] },
      };
      const glossary = loadGlossary(ROOT, `${INVALID_FIXTURES_DIR}/${folder}/glossary.json`) ?? {
        file: "content/glossary.json",
        text: "",
        data: { schemaVersion: 1 as const, entries: [] },
      };
      // A fixture without its own placement.json has no placement file: the real one is not under test.
      const placement = loadPlacement(ROOT, `${INVALID_FIXTURES_DIR}/${folder}/placement.json`);
      // Likewise a fixture without its own pfsa.json has no PFSA course list.
      const pfsa = loadPfsa(ROOT, `${INVALID_FIXTURES_DIR}/${folder}/pfsa.json`);
      // Likewise a fixture without its own role-cards.json has no role cards.
      const roleCards = loadRoleCards(ROOT, `${INVALID_FIXTURES_DIR}/${folder}/role-cards.json`);
      // And a fixture without its own activities.json has no activities file.
      const activities = loadActivities(ROOT, `${INVALID_FIXTURES_DIR}/${folder}/activities.json`);
      // And a fixture without its own chapters.json has no chapters file: the real one is not under test.
      const chapters = loadChapters(ROOT, `${INVALID_FIXTURES_DIR}/${folder}/chapters.json`);
      // And a fixture without its own mission.json has no Watch Gym mission: the real ones are not under test.
      const mission = loadMissionFile(ROOT, `${INVALID_FIXTURES_DIR}/${folder}/mission.json`);
      // And a fixture without its own scene.json has no authored scene: the real ones are not under test.
      const authored = loadAuthoredSceneFile(ROOT, `${INVALID_FIXTURES_DIR}/${folder}/scene.json`);
      const output = runRules({
        ...shared,
        lessons,
        verification,
        whatsNew,
        glossary,
        placement,
        pfsa,
        roleCards,
        activities: activities === null ? [] : [activities],
        chapters,
        missions: mission === null ? [] : [mission],
        authoredScenes: authored === null ? [] : [authored],
      }).map(formatIssue);
      const expected = readFileSync(join(INVALID, folder, "expected.txt"), "utf8")
        .replace(/\r\n/g, "\n")
        .split("\n")
        .filter((line) => line !== "");
      expect(output).toEqual(expected);
      // Each line comes from the folder's own rule: the lesson is valid in every other respect.
      expect(output.every((line) => line.includes(` ${ruleOf(folder)}: `))).toBe(true);
    });
  }
});

describe("the real tree", () => {
  it("has no problems", () => {
    expect(runRules(loadContext(ROOT)).map(formatIssue)).toEqual([]);
  });

  it("never reads a lesson from content/_fixtures/invalid/", () => {
    const dirs = loadContext(ROOT).lessons.map((l) => l.dir);
    expect(dirs.some((d) => d.startsWith(INVALID_FIXTURES_DIR))).toBe(false);
    expect(dirs).toContain("content/_fixtures/fx-a-goal-in-ten-actions");
  });
});

describe("safety rules let correct lessons through", () => {
  const fx = loadLesson(ROOT, "content/_fixtures/fx-a-goal-in-ten-actions", true);
  const withStep = (body: string) => {
    const mdxText = `<Step id="s">\n\n## Heading\n\n${body}\n\n</Step>\n`;
    const tree = parseLesson(fx.mdxPath, mdxText);
    return { ...fx, mdxText, tree, steps: extractSteps(tree), parseError: null };
  };
  const safetyIds = new Set([
    "mdx-frontmatter",
    "mdx-code",
    "block-component",
    "unknown-component",
    "link-scheme",
  ]);
  const safetyIssues = (body: string) =>
    runRules(
      { ...shared, lessons: [withStep(body)] },
      RULES.filter((r) => safetyIds.has(r.id)),
    ).map(formatIssue);

  it("accepts a <Contested> whose sides are string literals only", () => {
    expect(
      safetyIssues(
        '<Contested sides={[{ claim: "Shape decides", source: "ifab-laws" }, { "claim": "It does not", "source": "ifab-laws" }]}>\n\nAre formations real?\n\n</Contested>',
      ),
    ).toEqual([]);
  });

  it("rejects sides with a template literal, a spread or an extra key", () => {
    for (const sides of [
      '[{ claim: `x`, source: "a" }]',
      "[...others]",
      '[{ claim: "x", source: "a", extra: "b" }]',
      '[{ claim: "x" }]',
    ]) {
      expect(safetyIssues(`<Contested sides={${sides}}>\n\nQ\n\n</Contested>`)).toHaveLength(1);
    }
  });

  it("accepts inline Fact, Stat and Num, flow Visual and Rule, and a figure Stat", () => {
    expect(
      safetyIssues(
        'A <Fact id="a">fact</Fact>, a <Stat id="b">stat</Stat> and <Num kind="shirt">nine</Num>.\n\n<Visual>\n\nPicture\n\n</Visual>\n\n<Rule id="r">\n\nThe rule.\n\n</Rule>\n\n<Stat variant="figure" />',
      ),
    ).toEqual([]);
  });

  it("accepts https links and paths inside the app", () => {
    expect(
      safetyIssues(
        "See the [laws](https://www.theifab.com/laws) and [the last lesson](/learn/fx-a-goal-in-ten-actions).",
      ),
    ).toEqual([]);
  });

  it("rejects a protocol-relative link", () => {
    expect(safetyIssues("See [this](//example.org).")).toHaveLength(1);
  });

  it("accepts a <ConnectRow to> app route and rejects a scheme or a protocol-relative route (T-08-48)", () => {
    const row = (to: string) => `<ConnectRow to="${to}">${"\n\n"}Open${"\n\n"}</ConnectRow>`;
    expect(safetyIssues(row("/watch-gym"))).toEqual([]);
    for (const to of ["javascript:alert(1)", "//example.org/"]) {
      const found = safetyIssues(row(to));
      expect(found.filter((m) => m.includes("link-scheme"))).toHaveLength(1);
    }
  });
});

describe("glossary-term counts a repeated id", () => {
  const fx = loadLesson(ROOT, "content/_fixtures/fx-pitch-tools", true);
  const glossaryIds = new Set(["glossary-term"]);
  const issues = (body: string) => {
    const mdxText = `<Step id="s">

## Heading

${body}

</Step>
`;
    const tree = parseLesson(fx.mdxPath, mdxText);
    const lesson = { ...fx, mdxText, tree, steps: extractSteps(tree), parseError: null };
    return runRules(
      { ...shared, lessons: [lesson] },
      RULES.filter((r) => glossaryIds.has(r.id)),
    ).map(formatIssue);
  };

  it("accepts one use of each of three known terms", () => {
    expect(
      issues(
        '<Term id="penalty-area">a</Term> <Term id="goal-line">b</Term> <Term id="back-four">c</Term>',
      ),
    ).toEqual([]);
  });

  it("rejects the second use of one term in a step", () => {
    expect(issues('<Term id="penalty-area">a</Term> and <Term id="penalty-area">b</Term>')).toEqual(
      [
        `${fx.mdxPath}:5 glossary-term: Step “s” marks 2 terms; the limit is 3, and only the first use of a term. Unmark the rest.`,
      ],
    );
  });
});

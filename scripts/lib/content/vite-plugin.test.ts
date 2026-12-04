import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { LessonSpec } from "../../../src/schemas/lesson.ts";
import {
  AUTHORED_SCENES_VIRTUAL_ID,
  announcedOnly,
  authoredSceneRefs,
  buildChaptersModule,
  buildDatasets,
  buildLessonMeta,
  buildMissionEntries,
  buildModuleData,
  CHAPTERS_VIRTUAL_PREFIX,
  DATA_FILES,
  discoverAuthoredSceneIds,
  discoverChapterTracks,
  discoverLessons,
  discoverMissions,
  doiUrl,
  includedMissions,
  isAuthoredSceneFile,
  isChaptersFile,
  isDataFile,
  isLessonFile,
  isMissionFile,
  isPlacementFile,
  lessonsPlugin,
  licenceName,
  localDate,
  META_VIRTUAL_PREFIX,
  type MissionCatalogLike,
  type ModuleData,
  matchFacts,
  mergeFixtureChapters,
  missionClip,
  orderMissions,
  otherTrackActivities,
  readAuthoredScene,
  readChaptersFile,
  readDataFiles,
  readFixtureChaptersFile,
  readLessonClaims,
  readLessonMeta,
  readLessonStepHeadings,
  readLessonTermIds,
  readPfsaFile,
  renderChaptersModule,
  renderMetaModule,
  renderModule,
  renderSpecModule,
  renderWatchGymModule,
  SCENE_VIRTUAL_PREFIX,
  SPEC_VIRTUAL_PREFIX,
  selectMissions,
  summaryOf,
  tourOf,
  WATCH_GYM_VIRTUAL_ID,
} from "./vite-plugin.ts";

const temps: string[] = [];

afterEach(() => {
  while (temps.length > 0) {
    const dir = temps.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

/** A throwaway root with a space in its path, like the learner's project folder. */
function root(): string {
  const dir = mkdtempSync(join(tmpdir(), "tnk lessons "));
  temps.push(dir);
  return dir;
}

/** A minimal spec-v1 lesson; overrides replace top-level fields. */
function spec(overrides: Partial<LessonSpec> & Record<string, unknown> = {}): LessonSpec {
  return {
    id: "l-one",
    version: 1,
    title: "T",
    track: "t01-the-game",
    chapter: "part-a",
    concepts: ["scoring-a-goal"],
    prerequisites: [],
    durationMin: 5,
    effort: "low",
    status: "draft",
    author: "test",
    roles: [],
    competencies: [],
    template: "concept",
    steps: [{ id: "hook", stage: "hook", dataRefs: [] }],
    quiz: [],
    sources: [],
    dataRefs: [],
    ...overrides,
  } as LessonSpec;
}

function lesson(base: string, segments: string[], spec: Record<string, unknown>): void {
  const dir = join(base, ...segments);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "lesson.json"), JSON.stringify(spec));
  writeFileSync(join(dir, "lesson.mdx"), "");
}

describe("discoverLessons", () => {
  it("finds track lessons and fixtures, never content/_fixtures/invalid", () => {
    const base = root();
    lesson(base, ["content", "tracks", "t01", "part-a", "l-one"], spec({ id: "l-one" }));
    lesson(base, ["content", "_fixtures", "fx-one"], spec({ id: "fx-one" }));
    lesson(base, ["content", "_fixtures", "invalid", "no-frontmatter"], {
      id: "bad",
      status: "draft",
    });
    mkdirSync(join(base, "content", "_fixtures", "invalid"), { recursive: true });
    writeFileSync(
      join(base, "content", "_fixtures", "invalid", "lesson.json"),
      JSON.stringify({ id: "bad-top", status: "draft" }),
    );

    const found = discoverLessons(base);
    expect(found.map((l) => [l.spec.id, l.fixture, l.dir])).toEqual([
      ["l-one", false, "/content/tracks/t01/part-a/l-one"],
      ["fx-one", true, "/content/_fixtures/fx-one"],
    ]);
  });

  it("returns nothing when content/ is missing", () => {
    expect(discoverLessons(root())).toEqual([]);
  });

  it("names the file when a lesson.json is not JSON", () => {
    const base = root();
    const dir = join(base, "content", "_fixtures", "broken");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "lesson.json"), "{");
    expect(() => discoverLessons(base)).toThrow(/^\/content\/_fixtures\/broken\/lesson\.json/);
  });

  it("stops on a lesson.json that breaks spec v1, naming the file and the first issue", () => {
    const base = root();
    lesson(base, ["content", "_fixtures", "long-title"], spec({ title: "x".repeat(41) }));
    expect(() => discoverLessons(base)).toThrow(
      /^\/content\/_fixtures\/long-title\/lesson\.json: \/title: /,
    );
  });

  it("reports an unknown top-level key", () => {
    const base = root();
    lesson(base, ["content", "_fixtures", "extra"], spec({ summary: "no" }));
    expect(() => discoverLessons(base)).toThrow(
      /^\/content\/_fixtures\/extra\/lesson\.json: \/: .*summary/,
    );
  });
});

const data: ModuleData = {
  curriculum: { tracks: [] },
  order: [],
  whatsNew: { schemaVersion: 1, entries: [] },
  buildDate: "2026-11-28",
  activities: { entries: [], conceptOrder: [], byTrack: {} },
  appTour: null,
  missionIds: [],
  chapterTracks: [],
};

describe("renderModule", () => {
  it("writes root-relative ids through JSON.stringify and no absolute path", () => {
    const code = renderModule(
      [{ spec: spec({ id: 'x"y', status: "shipped" }), fixture: false, dir: "/content/a b" }],
      data,
    );
    expect(code).toContain('"x\\"y": () => import("/content/a b/lesson.mdx"),');
    expect(code).toContain('"fixture":false}');
    expect(code).not.toContain('"dir"');
    expect(code).not.toMatch(/[A-Za-z]:[\\/]/);
  });

  it("emits empty exports when nothing is included", () => {
    expect(renderModule([], data)).toBe(
      [
        "export const lessons = [];",
        "export const loaders = {\n\n};",
        "export const specs = {\n\n};",
        "export const metas = {\n\n};",
        'export const curriculum = {"tracks":[]};',
        "export const order = [];",
        'export const whatsNew = {"schemaVersion":1,"entries":[]};',
        'export const buildDate = "2026-11-28";',
        'export const activities = {"entries":[],"conceptOrder":[],"byTrack":{}};',
        "export const appTour = null;",
        "export const missionIds = [];",
        "export const chapterModules = {\n\n};",
        "",
      ].join("\n"),
    );
  });
});

describe("lesson summaries and spec modules (07-19 gap closure)", () => {
  const full = spec({
    id: "l-two",
    status: "shipped",
    steps: [
      { id: "hook", stage: "hook", dataRefs: [] },
      {
        id: "touch",
        stage: "touch",
        interaction: { id: "pitch-size", props: { unit: "m" } },
        dataRefs: ["data:x/v1"],
      },
      {
        id: "lock",
        stage: "lock-in",
        interaction: { id: "quiz-choice", props: { itemId: "q1" } },
        dataRefs: [],
      },
    ],
    quiz: [
      {
        id: "q1",
        type: "choice",
        question: "Q?",
        options: [
          { id: "a", label: "A" },
          { id: "b", label: "B" },
        ],
        answer: "a",
        explanation: "Because.",
        review: false,
      },
    ],
  });
  const included = { spec: full, fixture: false, dir: "/content/t/l-two" };

  it("lists a lesson with steps cut to id, stage and item interaction, items to id, type and review", () => {
    const summary = summaryOf(included);
    expect(summary.steps).toEqual([
      { id: "hook", stage: "hook" },
      { id: "touch", stage: "touch" },
      { id: "lock", stage: "lock-in", interaction: { id: "quiz-choice", props: { itemId: "q1" } } },
    ]);
    expect(summary.quiz).toEqual([{ id: "q1", type: "choice", review: false }]);
    expect(summary).toMatchObject({ id: "l-two", fixture: false });
    // The index carries no per-lesson payload beyond its place, time and structure (08-01).
    expect(Object.keys(summary).sort()).toEqual([
      "chapter",
      "concepts",
      "durationMin",
      "effort",
      "fixture",
      "id",
      "prerequisites",
      "quiz",
      "status",
      "steps",
      "title",
      "track",
    ]);
    const code = renderModule([included], data);
    expect(code).not.toContain("Because.");
    expect(code).not.toContain("data:x/v1");
    expect(code).toContain(
      `"l-two": () => import(${JSON.stringify(`${SPEC_VIRTUAL_PREFIX}l-two`)}),`,
    );
  });

  it("keeps one resume item in a judge-step summary by reading the first frame id", () => {
    const judge = {
      ...included,
      spec: {
        ...full,
        steps: [
          {
            id: "judge",
            stage: "lock-in" as const,
            interaction: {
              id: "offside-line",
              props: { frames: [{ itemId: "q-frame-1" }, { itemId: "q-frame-2" }] },
            },
            dataRefs: [],
          },
        ],
      },
    };
    expect(summaryOf(judge).steps).toEqual([
      {
        id: "judge",
        stage: "lock-in",
        interaction: { id: "offside-line", props: { itemId: "q-frame-1" } },
      },
    ]);
  });

  it("writes the full spec of one lesson into its own module", () => {
    const code = renderSpecModule(included);
    expect(code.startsWith("export default ")).toBe(true);
    const parsed = JSON.parse(code.slice("export default ".length).trim().replace(/;$/, ""));
    expect(parsed).toEqual({ ...full, fixture: false, dir: "/content/t/l-two" });
  });
});

describe("lesson meta modules (08-01, ADR 0026)", () => {
  const repo = join(import.meta.dirname, "..", "..", "..");

  /** The plugin's resolveId and load hooks for a build of the repo, with or without the fixtures. */
  function hooks(includeFixtures: boolean) {
    const before = process.env.VITE_INCLUDE_FIXTURES;
    if (includeFixtures) process.env.VITE_INCLUDE_FIXTURES = "1";
    else delete process.env.VITE_INCLUDE_FIXTURES;
    const plugin = lessonsPlugin();
    const configResolved = plugin.configResolved as (config: unknown) => void;
    configResolved({ root: repo, command: "build", mode: "production" });
    if (before === undefined) delete process.env.VITE_INCLUDE_FIXTURES;
    else process.env.VITE_INCLUDE_FIXTURES = before;
    const resolveId = plugin.resolveId as (id: string) => string | null;
    const load = plugin.load as (id: string) => string | null;
    return {
      resolve: (id: string) => resolveId.call({}, id),
      load: (id: string) => load.call({}, id),
    };
  }

  it("lists one lazy meta loader per included lesson in the shell", () => {
    const included = discoverLessons(repo).filter((l) => l.spec.id === "fx-pitch-tools");
    const code = renderModule(included, data);
    expect(code).toContain(
      `"fx-pitch-tools": () => import(${JSON.stringify(`${META_VIRTUAL_PREFIX}fx-pitch-tools`)}),`,
    );
  });

  it("renders a fixture lesson's meta module with its headings and screen citations", () => {
    const { resolve, load } = hooks(true);
    const id = resolve(`${META_VIRTUAL_PREFIX}fx-pitch-tools`);
    expect(id).toBe(`\0${META_VIRTUAL_PREFIX}fx-pitch-tools`);
    const code = load(id ?? "") ?? "";
    expect(code.startsWith("export default ")).toBe(true);
    expect(code).not.toMatch(/export const /);
    const meta = JSON.parse(code.slice("export default ".length).trim().replace(/;$/, ""));
    expect(meta.stepHeadings["hook-the-grid"]).toBe("The pitch is a grid");
    expect(meta.citations).toBeTypeOf("object");
  });

  it("refuses the meta of a lesson the build leaves out, so it never gets a chunk (T-08-01)", () => {
    const { resolve, load } = hooks(false);
    expect(() => load(resolve(`${META_VIRTUAL_PREFIX}fx-pitch-tools`) ?? "")).toThrow(
      /no included lesson "fx-pitch-tools"/,
    );
    expect(() => load(resolve(`${META_VIRTUAL_PREFIX}no-such-lesson`) ?? "")).toThrow(
      /no included lesson "no-such-lesson"/,
    );
  });

  it("shell holds only the index: no source title, glossary definition or step heading", () => {
    const included = discoverLessons(repo).filter((l) => l.fixture || l.spec.status === "shipped");
    const files = readDataFiles(repo);
    const shell = renderModule(included, buildModuleData(files, included, "2026-11-28"));
    // A lesson title is part of the index, so a step heading that repeats it (referee-team: "Who runs a
    // match?", 08-28) is allowed in the shell; every other step heading must stay out of it.
    const titles = new Set(included.map((l) => l.spec.title));
    let checked = 0;
    for (const lesson of included) {
      const meta = readLessonMeta(repo, files, lesson);
      const words = [
        ...Object.values(meta.stepHeadings),
        ...Object.values(meta.sources).map((source) => source.title),
        ...Object.values(meta.glossary).map((entry) => entry.definition),
        ...Object.values(meta.conceptSummaries),
      ];
      for (const text of words) {
        if (titles.has(text)) continue;
        expect(shell, text).not.toContain(JSON.stringify(text).slice(1, -1));
        checked += 1;
      }
    }
    expect(checked, "the fixtures and shipped lessons carry words to check").toBeGreaterThan(20);
    for (const name of ["sources", "glossary", "citations", "stepHeadings", "conceptSummaries"]) {
      expect(shell).not.toContain(`export const ${name} `);
    }
  });

  it("carries the headings of a linked included lesson, never of one the build leaves out", () => {
    const all = discoverLessons(repo);
    const loop = all.find((l) => l.spec.id === "the-lesson-loop");
    const golden = all.find((l) => l.spec.id === "pitch-dimensions");
    if (!loop || !golden) throw new Error("lessons missing");
    const files = readDataFiles(repo);
    const withGolden = readLessonMeta(repo, files, loop, [loop, golden]);
    expect(Object.keys(withGolden.linkedHeadings)).toEqual(["pitch-dimensions"]);
    expect(withGolden.linkedHeadings["pitch-dimensions"]).toEqual(
      readLessonStepHeadings(repo, [golden])["pitch-dimensions"],
    );
    expect(readLessonMeta(repo, files, loop, [loop]).linkedHeadings).toEqual({});
  });

  it("keeps every step heading out of the shell module", () => {
    const included = discoverLessons(repo).filter((l) => l.fixture || l.spec.status === "shipped");
    const files = readDataFiles(repo);
    const shell = renderModule(included, buildModuleData(files, included, "2026-11-28"));
    const headings = Object.values(readLessonStepHeadings(repo, included)).flatMap((steps) =>
      Object.values(steps),
    );
    expect(headings.length).toBeGreaterThan(10);
    // A heading that repeats a lesson title is in the index by design (referee-team, 08-28).
    const titles = new Set(included.map((l) => l.spec.title));
    for (const heading of headings) {
      if (titles.has(heading)) continue;
      expect(shell, heading).not.toContain(JSON.stringify(heading));
    }
  });
});

describe("readDataFiles", () => {
  it("stops on a What's new file that breaks its schema, naming the file", () => {
    const base = root();
    for (const rel of DATA_FILES) mkdirSync(join(base, rel, ".."), { recursive: true });
    writeFileSync(join(base, "research", "concept-map.json"), '{"concepts":[]}');
    writeFileSync(join(base, "research", "SOURCE_REGISTRY.json"), "[]");
    writeFileSync(join(base, "research", "SOURCE_ALIASES.json"), '{"aliases":{}}');
    writeFileSync(
      join(base, "content", "whats-new.json"),
      JSON.stringify({ schemaVersion: 1, entries: [{ date: "soon" }] }),
    );
    expect(() => readDataFiles(base)).toThrow(/^\/content\/whats-new\.json: \/entries\/0\//);
  });

  it("drops What's new entries whose lessons are all left out of the build (WR-09)", () => {
    const repo = join(import.meta.dirname, "..", "..", "..");
    const included = discoverLessons(repo).filter((l) => l.spec.id === "fx-pitch-tools");
    const entry = (lessonIds: string[]) => ({
      date: "2026-11-28",
      title: "T",
      summary: "S",
      lessonIds,
    });
    const feed = {
      schemaVersion: 1 as const,
      entries: [entry([]), entry(["fx-pitch-tools"]), entry(["fx-a-goal-in-ten-actions"])],
    };
    expect(announcedOnly(feed, included).entries.map((e) => e.lessonIds)).toEqual([
      [],
      ["fx-pitch-tools"],
    ]);
    expect(announcedOnly(feed, []).entries.map((e) => e.lessonIds)).toEqual([[]]);
  });

  it("reads the real repo files and builds data for the fixture only", () => {
    const repo = join(import.meta.dirname, "..", "..", "..");
    const included = discoverLessons(repo).filter((l) => l.fixture);
    const out = buildModuleData(readDataFiles(repo), included, "2026-11-28");
    expect(out.curriculum.tracks).toHaveLength(29);
    expect([...out.order].sort()).toEqual(included.map((l) => l.spec.id).sort());
    const goal = included.find((l) => l.spec.id === "fx-a-goal-in-ten-actions");
    if (!goal) throw new Error("fixture missing");
    expect(readLessonMeta(repo, readDataFiles(repo), goal).conceptSummaries).toHaveProperty(
      "scoring-a-goal",
    );
    expect(out.whatsNew.entries.length).toBeGreaterThanOrEqual(1);
  });

  it("numbers each fixture screen's sources from its claims and puts them in its meta's sources", () => {
    const repo = join(import.meta.dirname, "..", "..", "..");
    const included = discoverLessons(repo).filter((l) => l.fixture);
    const files = readDataFiles(repo);
    expect(readLessonClaims(repo, included)["fx-a-goal-in-ten-actions"]?.length).toBeGreaterThan(0);
    const goal = included.find((l) => l.spec.id === "fx-a-goal-in-ten-actions");
    if (!goal) throw new Error("fixture missing");
    const out = readLessonMeta(repo, files, goal);
    const steps = out.citations;
    expect(steps["connect-shapes"]).toContain("src-planetfootball-formations-whiteboard");
    expect(steps["do-the-goal-rule"]).toEqual(["src-ifab-laws-2026-27"]);
    expect(out.ruleSource).toBe("src-ifab-laws-2026-27");
    expect(steps["see-the-chain"]).toEqual(["data:wyscout/v1-809b8aff1fda"]);
    expect(out.datasets["wyscout/v1-809b8aff1fda"]).toEqual({
      dataset: "wyscout",
      version: "v1-809b8aff1fda",
      licence: "CC BY 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
      attribution:
        "Pappalardo, L. et al. A public data set of spatio-temporal match events in soccer competitions. Sci Data 6, 236 (2019). doi:10.1038/s41597-019-0247-7",
      generatedAt: "2026-11-28T01:48:01Z",
      url: "https://doi.org/10.1038/s41597-019-0247-7",
    });
    for (const id of Object.values(steps).flat()) {
      if (!id.startsWith("data:")) expect(out.sources[id]?.id).toBe(id);
    }
  });
});

describe("interaction sources in the screen citations (08-26)", () => {
  const repo = join(import.meta.dirname, "..", "..", "..");

  it("lists the Law a pitch explorer's readout cites, so its chip has a source-line number", () => {
    const files = readDataFiles(repo);
    const lesson = discoverLessons(repo).find((l) => l.spec.id === "fx-pitch-tools");
    if (!lesson) throw new Error("fixture missing");
    const meta = readLessonMeta(repo, files, lesson);
    expect(meta.citations["touch-explore-markings"]).toEqual(["src-ifab-laws-2026-27"]);
    expect(meta.sources["src-ifab-laws-2026-27"]?.id).toBe("src-ifab-laws-2026-27");
    // Screens without that interaction gain nothing.
    expect(meta.citations["touch-the-striker"]).toBeUndefined();
  });

  it("keeps a source the text already cites at its first number", () => {
    const files = readDataFiles(repo);
    const lesson = discoverLessons(repo).find((l) => l.spec.id === "fx-pitch-tools");
    if (!lesson) throw new Error("fixture missing");
    const step = lesson.spec.steps.find((st) => st.interaction?.id === "pitch-explorer");
    if (!step) throw new Error("fixture step missing");
    const claims = [
      {
        claimId: `${step.id}/fact-1`,
        component: "Fact" as const,
        stepId: step.id,
        line: 1,
        sourceIds: ["src-pl-handbook-2026-27", "src-ifab-laws-2026-27"],
        dataRef: null,
        text: "x",
      },
    ];
    const meta = buildLessonMeta(files, lesson.spec, { claims });
    expect(meta.citations[step.id]).toEqual(["src-pl-handbook-2026-27", "src-ifab-laws-2026-27"]);
  });
});

describe("step headings slice", () => {
  const repo = join(import.meta.dirname, "..", "..", "..");

  it("reads the heading text of every screen of an included lesson", () => {
    const included = discoverLessons(repo).filter((l) => l.spec.id === "fx-pitch-tools");
    const headings = readLessonStepHeadings(repo, included);
    expect(Object.keys(headings)).toEqual(["fx-pitch-tools"]);
    const steps = headings["fx-pitch-tools"] ?? {};
    expect(steps["predict-the-area"]).toBe("Which zone is the penalty area?");
    expect(steps["hook-the-grid"]).toBe("The pitch is a grid");
    for (const step of included[0]?.spec.steps ?? []) {
      expect(steps[step.id], `heading of ${step.id}`).toBeTruthy();
    }
  });

  it("is part of the lesson's own meta module, never the shell (08-01)", () => {
    const included = discoverLessons(repo).filter((l) => l.spec.id === "fx-pitch-tools");
    const files = readDataFiles(repo);
    const [tools] = included;
    if (!tools) throw new Error("fixture missing");
    const meta = readLessonMeta(repo, files, tools);
    expect(meta.stepHeadings["see-the-pitch"]).toBe("Read a spot on the pitch");
    expect(renderMetaModule(meta)).toContain('"see-the-pitch":"Read a spot on the pitch"');
    const shell = renderModule(included, buildModuleData(files, included, "2026-11-28"));
    expect(shell).not.toContain("Read a spot on the pitch");
    expect(shell).not.toContain("stepHeadings");
  });

  it("leaves out a lesson with no MDX file and defaults to an empty record", () => {
    const base = root();
    const lesson = {
      spec: spec({ id: "no-mdx", status: "shipped" }),
      fixture: false,
      dir: "/content/no-mdx",
    };
    expect(readLessonStepHeadings(base, [lesson])).toEqual({});
    expect(readLessonMeta(base, readDataFiles(repo), lesson).stepHeadings).toEqual({});
  });
});

describe("activities slice (07-16)", () => {
  const repo = join(import.meta.dirname, "..", "..", "..");

  it("carries the three Track 0 activities and their concepts in concept-map order", () => {
    const out = buildModuleData(readDataFiles(repo), [], "2026-11-28");
    expect(out.activities.entries.map((a) => a.id)).toEqual(["placement", "goals", "role-map"]);
    expect(out.activities.conceptOrder).toEqual([
      "personal-goals-page",
      "placement-diagnostic",
      "role-map",
    ]);
  });

  it("carries the Track 4 Watch Gym activity by track, without its concept", () => {
    const out = buildModuleData(readDataFiles(repo), [], "2026-11-28");
    expect(out.activities.byTrack).toEqual({
      "t04-watch-gym": [{ id: "watch-gym", title: "Watch Gym", route: "/watch-gym" }],
    });
    // A concept may share a lesson id (the content-leak gate), so none reaches the shell.
    expect(JSON.stringify(out.activities.byTrack)).not.toContain("one-question-clips");
    expect(out.activities.entries.map((a) => a.id)).not.toContain("watch-gym");
  });

  it("leaves a track with an empty activities list out of byTrack", () => {
    expect(
      otherTrackActivities({
        "t00-start-here": { schemaVersion: 1, activities: [] },
        "t02-x": { schemaVersion: 1, activities: [] },
      }),
    ).toEqual({});
  });

  it("adds the concepts of an included Track 0 lesson, and never the id of one left out", () => {
    const files = readDataFiles(repo);
    const tour = {
      spec: spec({
        id: "how-the-app-works",
        track: "t00-start-here",
        concepts: ["how-the-app-works"],
      }),
      fixture: false,
      dir: "/content/tracks/t00-start-here/part-a/how-the-app-works",
    };
    const withTour = buildModuleData(files, [tour], "2026-11-28").activities.conceptOrder;
    expect(withTour).toEqual([
      "how-the-app-works",
      "personal-goals-page",
      "placement-diagnostic",
      "role-map",
    ]);
    const without = buildModuleData(files, [], "2026-11-28");
    expect(JSON.stringify(without.activities)).not.toContain("how-the-app-works");
    expect(JSON.stringify(without.activities)).not.toContain("the-lesson-loop");
    expect(without.appTour).toBeNull();
  });

  it("names the app tour for the footer only when the build includes it", () => {
    const included = [
      {
        spec: spec({ id: "how-the-app-works", title: "How this app works" }),
        fixture: false,
        dir: "/content/x",
      },
    ];
    expect(tourOf(included)).toEqual({ id: "how-the-app-works", title: "How this app works" });
    expect(tourOf([])).toBeNull();
  });

  it("is small: the slice stays under 1 KB of JSON", () => {
    const out = buildModuleData(readDataFiles(repo), [], "2026-11-28");
    expect(JSON.stringify(out.activities).length).toBeLessThan(1024);
  });

  it("stops on a Track 4 activities file that breaks its schema, naming the file", () => {
    const base = root();
    for (const rel of DATA_FILES) mkdirSync(join(base, rel, ".."), { recursive: true });
    writeFileSync(join(base, "research", "concept-map.json"), '{"concepts":[]}');
    writeFileSync(join(base, "research", "SOURCE_REGISTRY.json"), "[]");
    writeFileSync(join(base, "research", "SOURCE_ALIASES.json"), '{"aliases":{}}');
    writeFileSync(
      join(base, "content", "whats-new.json"),
      JSON.stringify({ schemaVersion: 1, entries: [] }),
    );
    mkdirSync(join(base, "content", "tracks", "t04-watch-gym"), { recursive: true });
    writeFileSync(
      join(base, "content", "tracks", "t04-watch-gym", "activities.json"),
      JSON.stringify({
        schemaVersion: 1,
        activities: [{ id: "x", title: "X", route: "/board", concept: "y" }],
      }),
    );
    expect(() => readDataFiles(base)).toThrow(
      /^\/content\/tracks\/t04-watch-gym\/activities\.json: /,
    );
  });

  it("stops on an activities file that breaks its schema, naming the file", () => {
    const base = root();
    for (const rel of DATA_FILES) mkdirSync(join(base, rel, ".."), { recursive: true });
    writeFileSync(join(base, "research", "concept-map.json"), '{"concepts":[]}');
    writeFileSync(join(base, "research", "SOURCE_REGISTRY.json"), "[]");
    writeFileSync(join(base, "research", "SOURCE_ALIASES.json"), '{"aliases":{}}');
    writeFileSync(
      join(base, "content", "whats-new.json"),
      JSON.stringify({ schemaVersion: 1, entries: [] }),
    );
    mkdirSync(join(base, "content", "tracks", "t00-start-here"), { recursive: true });
    writeFileSync(
      join(base, "content", "tracks", "t00-start-here", "activities.json"),
      JSON.stringify({
        schemaVersion: 1,
        activities: [{ id: "x", title: "X", route: "/nope", concept: "y" }],
      }),
    );
    expect(() => readDataFiles(base)).toThrow(
      /^\/content\/tracks\/t00-start-here\/activities\.json: /,
    );
  });
});

describe("glossary slice", () => {
  const repo = join(import.meta.dirname, "..", "..", "..");

  it("puts only the terms the lesson marks in its meta, with their sources", () => {
    const included = discoverLessons(repo).filter((l) => l.spec.id === "fx-pitch-tools");
    const termIds = readLessonTermIds(repo, included);
    expect(termIds).toContain("penalty-area");
    const [tools] = included;
    if (!tools) throw new Error("fixture missing");
    const out = readLessonMeta(repo, readDataFiles(repo), tools);
    expect(Object.keys(out.glossary)).toContain("penalty-area");
    expect(Object.keys(out.glossary)).not.toContain("back-four");
    expect(out.glossary["penalty-area"]?.term).toBe("Penalty area");
    // The card names the publisher and title, so the source is in the sources slice.
    expect(out.sources["src-ifab-laws-2026-27"]?.publisher).toBe("The IFAB");
  });

  it("emits an empty record when the lesson marks no term", () => {
    const included = discoverLessons(repo).filter((l) => l.spec.id === "fx-a-goal-in-ten-actions");
    expect(readLessonTermIds(repo, included)).toEqual([]);
    const [goal] = included;
    if (!goal) throw new Error("fixture missing");
    expect(readLessonMeta(repo, readDataFiles(repo), goal).glossary).toEqual({});
  });

  it("emits an empty record for a lesson with no MDX file", () => {
    const lesson = { spec: spec({ id: "no-mdx" }), fixture: false, dir: "/content/no-mdx" };
    expect(readLessonMeta(root(), readDataFiles(repo), lesson).glossary).toEqual({});
  });

  it("stops on a glossary that breaks its schema, naming the file", () => {
    const base = root();
    for (const rel of DATA_FILES) mkdirSync(join(base, rel, ".."), { recursive: true });
    writeFileSync(join(base, "research", "concept-map.json"), '{"concepts":[]}');
    writeFileSync(join(base, "research", "SOURCE_REGISTRY.json"), "[]");
    writeFileSync(join(base, "research", "SOURCE_ALIASES.json"), '{"aliases":{}}');
    writeFileSync(
      join(base, "content", "whats-new.json"),
      JSON.stringify({ schemaVersion: 1, entries: [] }),
    );
    writeFileSync(
      join(base, "content", "glossary.json"),
      JSON.stringify({ schemaVersion: 1, entries: [{ id: "x" }] }),
    );
    expect(() => readDataFiles(base)).toThrow(/^\/content\/glossary\.json: \/entries\/0\//);
  });
});

describe("data credits", () => {
  it("writes CC licence ids in words and keeps others", () => {
    expect(licenceName("CC-BY-4.0")).toBe("CC BY 4.0");
    expect(licenceName("ODbL-1.0")).toBe("ODbL-1.0");
  });

  it("links the DOI in an attribution", () => {
    expect(doiUrl("Sci Data 6 (2019). doi:10.1038/s41597-019-0247-7")).toBe(
      "https://doi.org/10.1038/s41597-019-0247-7",
    );
    expect(doiUrl("See doi:10.1000/xyz. Thanks")).toBe("https://doi.org/10.1000/xyz");
    expect(doiUrl("No identifier here")).toBeUndefined();
  });

  it("credits only cited data keys that the catalog lists", () => {
    const catalog = {
      datasets: [{ dataset: "w", version: "v1-a", license: "CC-BY-4.0", attribution: "A" }],
    };
    expect(buildDatasets(catalog, ["data:w/v1-a", "data:w/v1-b", "src-x"])).toEqual({
      "w/v1-a": { dataset: "w", version: "v1-a", licence: "CC BY 4.0", attribution: "A" },
    });
  });
});

describe("isDataFile", () => {
  const base = join(tmpdir(), "tnk root");
  it.each([
    [join(base, "research", "concept-map.json"), true],
    [join(base, "content", "whats-new.json"), true],
    [join(base, "research", "roles.json"), false],
  ])("%s -> %s", (file, expected) => {
    expect(isDataFile(base, file)).toBe(expected);
  });
});

describe("localDate", () => {
  it("formats the local calendar date", () => {
    expect(localDate(new Date(2026, 10, 28, 23, 30))).toBe("2026-11-28");
  });
});

describe("isLessonFile", () => {
  const base = join(tmpdir(), "tnk root");
  it.each([
    [join(base, "content", "_fixtures", "fx", "lesson.json"), true],
    [join(base, "content", "tracks", "t", "c", "l", "lesson.mdx"), true],
    [join(base, "content", "whats-new.json"), false],
    [join(base, "src", "lesson.mdx"), false],
  ])("%s -> %s", (file, expected) => {
    expect(isLessonFile(base, file)).toBe(expected);
  });
});

describe("the PFSA course list file (ADR 0020)", () => {
  it("is behind the start module, so editing it rebuilds that module in dev", () => {
    const base = join(tmpdir(), "tnk root");
    expect(isPlacementFile(base, join(base, "content", "pfsa", "pfsa.json"))).toBe(true);
    expect(isPlacementFile(base, join(base, "content", "pfsa", "verification.json"))).toBe(false);
  });

  it("is read with its own status, absent in a tree without it, and stops the build when broken", () => {
    const dir = root();
    expect(readPfsaFile(dir)).toBeNull();
    mkdirSync(join(dir, "content", "pfsa"), { recursive: true });
    const file = join(dir, "content", "pfsa", "pfsa.json");
    const list = {
      schemaVersion: 1,
      status: "draft",
      author: "gsd-executor/07-02",
      source: "src-pfsa-course-list",
      courses: [{ id: "level-2-x", name: "Level 2 X" }],
    };
    writeFileSync(file, JSON.stringify(list), "utf8");
    expect(readPfsaFile(dir)?.status).toBe("draft");
    writeFileSync(file, JSON.stringify({ ...list, courses: [] }), "utf8");
    expect(() => readPfsaFile(dir)).toThrow("/content/pfsa/pfsa.json");
  });
});

describe("Watch Gym missions (08-08, D-26)", () => {
  const repo = join(import.meta.dirname, "..", "..", "..");
  const study = { command: "build", includeFixtures: false, test: false } as const;
  const fixtures = { command: "build", includeFixtures: true, test: false } as const;
  const dev = { command: "serve", includeFixtures: false, test: false } as const;

  /** A mission file under a temporary root; `overrides` replace top-level fields of fx-wg-tap. */
  function writeMission(base: string, dir: string, overrides: Record<string, unknown> = {}) {
    const tap = JSON.parse(
      readFileSync(
        join(repo, "content/_fixtures/watch-gym/level-1/fx-wg-tap/mission.json"),
        "utf8",
      ),
    );
    const mission = { ...tap, ...overrides };
    const folder = join(base, ...dir.split("/"), String(mission.id));
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, "mission.json"), JSON.stringify(mission));
  }

  it("finds the three Level 1 fixture missions, marked as fixtures", () => {
    const found = discoverMissions(repo).filter((m) => m.fixture);
    expect(found.map((m) => m.mission.id).sort()).toEqual([
      "fx-wg-player",
      "fx-wg-tap",
      "fx-wg-zone",
    ]);
  });

  it("stops on a mission that breaks the schema, naming the file and the first issue", () => {
    const base = root();
    writeMission(base, "content/watch-gym/level-1", { id: "bad-one", level: 9 });
    expect(() => discoverMissions(base)).toThrow(
      /^\/content\/watch-gym\/level-1\/bad-one\/mission\.json: \/level: /,
    );
  });

  it("selects missions like lessons: study shipped only, fixtures build adds shippable and fixtures, Level 1 only", () => {
    const base = root();
    writeMission(base, "content/watch-gym/level-1", { id: "m-shipped", status: "shipped" });
    writeMission(base, "content/watch-gym/level-1", { id: "m-shippable", status: "shippable" });
    writeMission(base, "content/watch-gym/level-1", { id: "m-draft", status: "draft" });
    writeMission(base, "content/watch-gym/level-1", {
      id: "m-level-two",
      status: "shipped",
      level: 2,
    });
    writeMission(base, "content/_fixtures/watch-gym/level-1", { id: "fx-m", status: "draft" });
    const all = discoverMissions(base);
    const ids = (mode: Parameters<typeof selectMissions>[1]) =>
      selectMissions(all, mode)
        .map((m) => m.mission.id)
        .sort();
    expect(ids(study)).toEqual(["m-shipped"]);
    expect(ids(fixtures)).toEqual(["fx-m", "m-shippable", "m-shipped"]);
    expect(ids(dev)).toEqual(["m-draft", "m-shippable", "m-shipped"]);
    expect(ids({ ...dev, includeFixtures: true })).toEqual([
      "fx-m",
      "m-draft",
      "m-shippable",
      "m-shipped",
    ]);
  });

  it("orders missions by chapter order, then id; a mission with no known chapter comes last", () => {
    const m = (id: string, chapterId?: string) => ({ mission: { id, chapterId } });
    const ordered = orderMissions(
      [m("b", "the-laws"), m("z"), m("a", "the-laws"), m("c", "the-pitch")],
      ["the-pitch", "the-laws"],
    );
    expect(ordered.map((x) => x.mission.id)).toEqual(["c", "a", "b", "z"]);
  });

  it("reads the scoreline, date and season from a pipeline scene label", () => {
    expect(matchFacts("Manchester City 5-0 Liverpool, 9 Sep 2017: Sané goal, second half")).toEqual(
      { scoreline: "Manchester City 5–0 Liverpool", date: "2017-09-09", season: "2017/18" },
    );
    expect(matchFacts("Tottenham Hotspur 2-0 Manchester United, 31 Jan 2018: goal").season).toBe(
      "2017/18",
    );
    expect(matchFacts("A hand-made scene: no match")).toEqual({
      scoreline: "A hand-made scene",
      date: null,
      season: null,
    });
  });

  it("resolves the clip of fx-wg-tap from the catalog with its hash, window and Wyscout credit", () => {
    const files = readDataFiles(repo);
    const catalog = files.catalog as MissionCatalogLike;
    const tap = discoverMissions(repo).find((m) => m.mission.id === "fx-wg-tap");
    const recon = tap?.mission.media.reconstruction;
    if (!recon) throw new Error("fx-wg-tap has no reconstruction");
    const clip = missionClip(catalog, recon);
    expect(clip).toMatchObject({
      path: "wyscout/v1-809b8aff1fda/scene-wyscout-2499754-sane-goal.json",
      window: [8.5, 18.97],
      sourceWords: "Wyscout event data",
      credit: "Data: Wyscout open data (Pappalardo et al. 2019), CC BY 4.0.",
      licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    });
    expect(clip?.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(missionClip(catalog, { ...recon, scene: "no-such-scene" })).toBeNull();
  });

  it("writes one module of entries with questions and the cited sources, never an absolute path", () => {
    const files = readDataFiles(repo);
    const entries = buildMissionEntries(
      { ...files, catalog: files.catalog as MissionCatalogLike },
      includedMissions(repo, fixtures),
    );
    const tap = entries.find((e) => e.id === "fx-wg-tap");
    expect(tap?.watch).toEqual(["Watch the ball reach Sané.", "Notice who passes to him."]);
    expect(tap?.questions[0]?.answer).toEqual({
      kind: "tap-point",
      x: 99.5,
      y: 24.84,
      tolerance: 4,
    });
    expect(Object.keys(tap?.sources ?? {})).toEqual(["src-wyscout-public-dataset"]);
    const code = renderWatchGymModule(entries);
    expect(code.startsWith("export const missions = ")).toBe(true);
    expect(code).not.toMatch(/(?<![A-Za-z])[A-Za-z]:[\\/]/);
  });

  it("leaves every fixture mission out of the study build's module and shell id list (T-08-17)", () => {
    const loader = (includeFixtures: boolean) => {
      const before = process.env.VITE_INCLUDE_FIXTURES;
      if (includeFixtures) process.env.VITE_INCLUDE_FIXTURES = "1";
      else delete process.env.VITE_INCLUDE_FIXTURES;
      const plugin = lessonsPlugin();
      (plugin.configResolved as (config: unknown) => void)({
        root: repo,
        command: "build",
        mode: "production",
      });
      if (before === undefined) delete process.env.VITE_INCLUDE_FIXTURES;
      else process.env.VITE_INCLUDE_FIXTURES = before;
      const resolveId = plugin.resolveId as (id: string) => string | null;
      const load = plugin.load as (id: string) => string | null;
      return (id: string) => load.call({}, resolveId.call({}, id) ?? "") ?? "";
    };
    const studyLoad = loader(false);
    expect(studyLoad(WATCH_GYM_VIRTUAL_ID)).not.toContain("fx-wg-");
    expect(studyLoad(WATCH_GYM_VIRTUAL_ID)).not.toContain("Where does Sané shoot from?");
    expect(studyLoad("virtual:tnk-lessons")).not.toContain("fx-wg-");
    // The three shipped Level 1 missions (08-23) are the whole study list; the two that end a chapter come first in chapter order (08-25).
    expect(studyLoad("virtual:tnk-lessons")).toContain(
      'export const missionIds = ["wg1-city-liverpool-shot-spot","wg1-city-liverpool-scorer","wg1-city-liverpool-flank"];',
    );
    expect(studyLoad(WATCH_GYM_VIRTUAL_ID)).toContain("wg1-city-liverpool-shot-spot");
    const walkerLoad = loader(true);
    expect(walkerLoad(WATCH_GYM_VIRTUAL_ID)).toContain("Where does Sané shoot from?");
    expect(walkerLoad("virtual:tnk-lessons")).toContain(
      'export const missionIds = ["wg1-city-liverpool-shot-spot","wg1-city-liverpool-scorer","fx-wg-player","fx-wg-tap","fx-wg-zone","wg1-city-liverpool-flank"];',
    );
  });

  it("knows a mission file, and not the invalid fixture folder", () => {
    const at = (rel: string) => isMissionFile(repo, join(repo, ...rel.split("/")));
    expect(at("content/watch-gym/level-1/a/mission.json")).toBe(true);
    expect(at("content/_fixtures/watch-gym/level-1/fx-wg-tap/mission.json")).toBe(true);
    expect(at("content/_fixtures/invalid/watch-gym--level-1/mission.json")).toBe(false);
  });
});

describe("Track chapters (08-10, D-02, ADR 0022)", () => {
  const chapterFile = (chapters: unknown[]) => ({
    schemaVersion: 1,
    track: "t01-the-game",
    chapterCount: 6,
    chapters,
  });
  const chapter = (id: string, lessons: string[], title = `Title of ${id}`) => ({
    id,
    title,
    concepts: [`${id}-concept`],
    lessons,
  });

  /** A temporary root with a chapters file and the given lessons (id and status) in part A. */
  function treeWith(doc: unknown, lessons: { id: string; status: string }[] = []): string {
    const base = root();
    const dir = join(base, "content", "tracks", "t01-the-game");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "chapters.json"), JSON.stringify(doc));
    for (const l of lessons) {
      lesson(
        base,
        ["content", "tracks", "t01-the-game", "part-a", l.id],
        spec({ id: l.id, status: l.status as "draft" }),
      );
    }
    return base;
  }

  /** Loads a virtual module of a temporary root through the plugin hooks, as Vite does. */
  function loadModule(base: string, id: string): string {
    const plugin = lessonsPlugin();
    (plugin.configResolved as (config: unknown) => void)({
      root: base,
      command: "build",
      mode: "production",
    });
    const resolveId = plugin.resolveId as (id: string) => string | null;
    const load = plugin.load as (id: string) => string | null;
    return load.call({}, resolveId.call({}, id) ?? "") ?? "";
  }

  it("reads the real Track 1 file: Chapter 1 'The pitch' lists its three lessons (08-19)", () => {
    const repo = join(import.meta.dirname, "..", "..", "..");
    expect(discoverChapterTracks(repo)).toEqual(["t01-the-game"]);
    const file = readChaptersFile(repo, "t01-the-game");
    expect(file.chapterCount).toBe(6);
    expect(file.chapters[0]).toMatchObject({
      id: "the-pitch",
      title: "The pitch",
      concepts: ["pitch-dimensions", "pitch-markings", "pitch-areas"],
      lessons: ["pitch-dimensions", "pitch-markings", "pitch-areas"],
    });
  });

  it("stops on a file that breaks the schema, naming the file and the first issue", () => {
    const base = treeWith(chapterFile([chapter("the-pitch", ["a"], "x".repeat(33))]));
    expect(() => readChaptersFile(base, "t01-the-game")).toThrow(
      /^\/content\/tracks\/t01-the-game\/chapters\.json: \/chapters\/0\/title: /,
    );
  });

  it("stops on a file that is not JSON", () => {
    const base = root();
    mkdirSync(join(base, "content", "tracks", "t01-the-game"), { recursive: true });
    writeFileSync(join(base, "content", "tracks", "t01-the-game", "chapters.json"), "{ nope");
    expect(() => readChaptersFile(base, "t01-the-game")).toThrow(
      /chapters\.json: not readable JSON/,
    );
  });

  it("lists a chapter's included lessons only, and the first chapter with none by title alone", () => {
    const base = treeWith(
      chapterFile([
        chapter("one", ["a", "draft-b"]),
        chapter("two", ["draft-c"]),
        chapter("three", ["draft-d"]),
        chapter("four", ["e"]),
      ]),
    );
    const built = buildChaptersModule(readChaptersFile(base, "t01-the-game"), new Set(["a", "e"]));
    expect(built.chapterCount).toBe(6);
    expect(built.chapters).toEqual([
      { id: "one", number: 1, title: "Title of one", concepts: ["one-concept"], lessons: ["a"] },
      // The first chapter with no included lesson: title only, nothing of its lessons or concepts.
      { id: "two", number: 2, title: "Title of two", concepts: [], lessons: [] },
      // "three" is the second empty one and is left out; "four" keeps its real number.
      { id: "four", number: 4, title: "Title of four", concepts: ["four-concept"], lessons: ["e"] },
    ]);
  });

  it("leaves every chapter after the first empty one out of the chunk text", () => {
    const base = treeWith(chapterFile([chapter("one", ["draft-a"]), chapter("two", ["draft-b"])]));
    const code = renderChaptersModule(
      buildChaptersModule(readChaptersFile(base, "t01-the-game"), new Set()),
    );
    expect(code).toContain("Title of one");
    expect(code).not.toContain("Title of two");
    expect(code).not.toContain("draft-a");
    expect(code).not.toContain("draft-b");
    expect(code).toMatch(/^export default \{/);
  });

  it("drops draft lessons in a study build and keeps shipped ones", () => {
    const base = treeWith(chapterFile([chapter("the-pitch", ["shipped-one", "draft-one"])]), [
      { id: "shipped-one", status: "shipped" },
      { id: "draft-one", status: "draft" },
    ]);
    const code = loadModule(base, `${CHAPTERS_VIRTUAL_PREFIX}t01-the-game`);
    expect(code).toContain('"lessons":["shipped-one"]');
    expect(code).not.toContain("draft-one");
  });

  it("throws for a track with no chapters file", () => {
    const base = treeWith(chapterFile([chapter("the-pitch", ["a"])]));
    expect(() => loadModule(base, `${CHAPTERS_VIRTUAL_PREFIX}t02-language-of-space`)).toThrow(
      /no chapters file for track "t02-language-of-space"/,
    );
  });

  it("the shell lists one lazy loader per track with a chapters file and no chapter text", () => {
    const good = treeWith(chapterFile([chapter("the-pitch", ["a"])]));
    expect(discoverChapterTracks(good)).toEqual(["t01-the-game"]);
    const code = renderModule([], { ...data, chapterTracks: ["t01-the-game"] });
    expect(code).toContain(
      'export const chapterModules = {\n  "t01-the-game": () => import("virtual:tnk-chapters/t01-the-game"),\n};',
    );
    expect(code).not.toContain("Title of");
  });

  it("stops on a chapters file with no chapter", () => {
    const bad = treeWith(chapterFile([]));
    expect(() => readChaptersFile(bad, "t01-the-game")).toThrow(/chapters\.json: \/chapters: /);
  });

  it("knows a chapters file, and no other file named alike", () => {
    const repo = join(import.meta.dirname, "..", "..", "..");
    const at = (rel: string) => isChaptersFile(repo, join(repo, ...rel.split("/")));
    expect(at("content/tracks/t01-the-game/chapters.json")).toBe(true);
    expect(at("content/tracks/t01-the-game/part-a/x/lesson.json")).toBe(false);
    expect(at("content/tracks/t01-the-game/activities.json")).toBe(false);
  });

  describe("wrap-ups in the module (08-22, D-21, T-08-22, T-08-54)", () => {
    const END = {
      missionId: "wg-mission",
      task: { prompt: "Say it in two sentences." },
      scout: {
        prompt: "What would a scout look for?",
        modelAnswer: [
          { text: "Point one.", sources: ["src-a"] },
          { text: "Point two.", sources: ["src-b", "src-a"] },
        ],
      },
    };
    const withEnd = (id: string, lessons: string[]) => ({ ...chapter(id, lessons), end: END });
    /** The file as the plugin reads it, parsed by the real schema. */
    const fileOf = (chapters: unknown[]) =>
      readChaptersFile(treeWith(chapterFile(chapters)), "t01-the-game");
    const wrapOf = (missions: string[], calls: string[][] = []) => ({
      missionIds: new Set(missions),
      sourcesOf: (ids: readonly string[]) => {
        calls.push([...ids]);
        return Object.fromEntries(ids.map((id) => [id, { id, title: `Title ${id}` } as never]));
      },
    });

    it("carries the end block and its sources when every lesson and the mission are in the build", () => {
      const calls: string[][] = [];
      const built = buildChaptersModule(
        fileOf([withEnd("one", ["a", "b"])]),
        new Set(["a", "b"]),
        wrapOf(["wg-mission"], calls),
      );
      expect(built.chapters[0]?.end).toEqual(END);
      expect(Object.keys(built.sources).sort()).toEqual(["src-a", "src-b"]);
      expect(calls).toEqual([["src-a", "src-b"]]);
    });

    it("leaves the end block out while a lesson of the chapter is not in the build", () => {
      const calls: string[][] = [];
      const built = buildChaptersModule(
        fileOf([withEnd("one", ["a", "draft-b"])]),
        new Set(["a"]),
        wrapOf(["wg-mission"], calls),
      );
      expect(built.chapters[0]?.lessons).toEqual(["a"]);
      expect(built.chapters[0]?.end).toBeUndefined();
      expect(built.sources).toEqual({});
      expect(calls).toEqual([]);
      const code = renderChaptersModule(built);
      expect(code).not.toContain("Point one.");
      expect(code).not.toContain("wg-mission");
    });

    it("leaves the end block out while its mission is not in the build, or when no wrap options are given", () => {
      const file = fileOf([withEnd("one", ["a"])]);
      expect(
        buildChaptersModule(file, new Set(["a"]), wrapOf(["another-mission"])).chapters[0]?.end,
      ).toBeUndefined();
      const plain = buildChaptersModule(file, new Set(["a"]));
      expect(plain.chapters[0]?.end).toBeUndefined();
      expect(plain.sources).toEqual({});
    });

    it("reads no registry for a build with no wrap-up (a tree without data files still loads)", () => {
      const base = treeWith(chapterFile([chapter("the-pitch", ["shipped-one"])]), [
        { id: "shipped-one", status: "shipped" },
      ]);
      const code = loadModule(base, `${CHAPTERS_VIRTUAL_PREFIX}t01-the-game`);
      expect(code).toContain('"sources":{}');
    });

    it("adds the fixture chapters after the last real one, numbered on from it, and never over a real one", () => {
      const real = buildChaptersModule(
        fileOf([chapter("one", ["a"]), chapter("two", ["draft-b"])]),
        new Set(["a"]),
      );
      expect(real.chapters.map((c) => c.number)).toEqual([1, 2]);
      const merged = mergeFixtureChapters(
        real,
        fileOf([withEnd("fx-chapter", ["fx-a"])]),
        new Set(["fx-a"]),
        wrapOf(["wg-mission"]),
      );
      expect(merged.chapters.map((c) => [c.id, c.number])).toEqual([
        ["one", 1],
        ["two", 2],
        ["fx-chapter", 3],
      ]);
      expect(merged.chapters[2]?.end).toEqual(END);
      expect(Object.keys(merged.sources).sort()).toEqual(["src-a", "src-b"]);
    });

    it("reads no fixture chapters file from a tree that has none", () => {
      const base = treeWith(chapterFile([chapter("a", ["a"])]));
      expect(readFixtureChaptersFile(base, "t01-the-game")).toBeNull();
    });

    describe("the real fixture chapter", () => {
      const repo = join(import.meta.dirname, "..", "..", "..");
      const modulePath = `${CHAPTERS_VIRTUAL_PREFIX}t01-the-game`;

      /** The real chapters module of this repo for a build with or without fixtures. */
      function realModule(includeFixtures: boolean): string {
        const before = process.env.VITE_INCLUDE_FIXTURES;
        if (includeFixtures) process.env.VITE_INCLUDE_FIXTURES = "1";
        else delete process.env.VITE_INCLUDE_FIXTURES;
        try {
          return loadModule(repo, modulePath);
        } finally {
          if (before === undefined) delete process.env.VITE_INCLUDE_FIXTURES;
          else process.env.VITE_INCLUDE_FIXTURES = before;
        }
      }

      it("parses, lists two fixture lessons and ends on a fixture mission whose sources are in the registry", () => {
        const file = readFixtureChaptersFile(repo, "t01-the-game");
        expect(file).not.toBeNull();
        const fx = file?.chapters[0];
        expect(fx?.id).toBe("fx-wrap-chapter");
        const lessons = new Set(
          discoverLessons(repo)
            .filter((l) => l.fixture)
            .map((l) => l.spec.id),
        );
        for (const id of fx?.lessons ?? []) expect(lessons.has(id)).toBe(true);
        const missions = discoverMissions(repo).filter((m) => m.fixture);
        expect(missions.map((m) => m.mission.id)).toContain(fx?.end?.missionId);
        const registry = readDataFiles(repo).registry.map((e) => e.id);
        for (const point of fx?.end?.scout.modelAnswer ?? []) {
          for (const source of point.sources) expect(registry).toContain(source);
        }
        expect(fx?.end?.task.prompt.split(/\s+/).length ?? 0).toBeLessThanOrEqual(25);
        expect(fx?.end?.scout.prompt.split(/\s+/).length ?? 0).toBeLessThanOrEqual(30);
      });

      it("is in the fixtures build with its wrap-up and its sources", () => {
        const code = realModule(true);
        expect(code).toContain("fx-wrap-chapter");
        expect(code).toContain("fx-wg-tap");
        expect(code).toContain("src-ifab-laws-2026-27");
      });

      it("never reaches a study or Vercel build (T-08-54)", () => {
        const code = realModule(false);
        expect(code).not.toContain("fx-");
        expect(code).not.toContain("Fixture wrap-up chapter");
      });
    });

    it("knows the fixture chapters file as a chapters file", () => {
      const repo = join(import.meta.dirname, "..", "..", "..");
      const at = (rel: string) => isChaptersFile(repo, join(repo, ...rel.split("/")));
      expect(at("content/_fixtures/chapters/t01-the-game.json")).toBe(true);
      expect(at("content/_fixtures/chapters/notes.txt")).toBe(false);
    });
  });

  it("knows an activities file of any track as a data file, and none deeper in a track", () => {
    const repo = join(import.meta.dirname, "..", "..", "..");
    const at = (rel: string) => isDataFile(repo, join(repo, ...rel.split("/")));
    expect(at("content/tracks/t00-start-here/activities.json")).toBe(true);
    expect(at("content/tracks/t04-watch-gym/activities.json")).toBe(true);
    expect(at("content/tracks/t04-watch-gym/part-a/activities.json")).toBe(false);
    expect(at("content/tracks/t04-watch-gym/chapters.json")).toBe(false);
  });
});

describe("Authored scenes (08-17, D-06, ADR 0024)", () => {
  const repo = join(import.meta.dirname, "..", "..", "..");

  /** The plugin hooks of a root, for a build (study) or for Vitest. */
  function hooksOf(base: string, test: boolean) {
    const plugin = lessonsPlugin();
    (plugin.configResolved as (config: unknown) => void)({
      root: base,
      command: "build",
      mode: test ? "test" : "production",
    });
    const resolveId = plugin.resolveId as (id: string) => string | null;
    const load = plugin.load as (id: string) => string | null;
    return {
      resolve: (id: string) => resolveId.call({}, id),
      load: (id: string) => load.call({}, resolveId.call({}, id) ?? "") ?? "",
    };
  }

  /** A temporary root with a scene file and one shipped lesson that names `named` (or none). */
  function treeWith(named: string | null): string {
    const base = root();
    mkdirSync(join(base, "content", "scenes"), { recursive: true });
    copyFileSync(
      join(repo, "content", "scenes", "kick-off-positions.json"),
      join(base, "content", "scenes", "kick-off-positions.json"),
    );
    const dir = ["content", "tracks", "t01-the-game", "part-a", "l-shows"];
    lesson(base, dir, spec({ id: "l-shows", status: "shipped" }));
    writeFileSync(
      join(base, ...dir, "lesson.mdx"),
      named === null ? "" : `<Step id="hook"><Visual scene="authored:${named}" /></Step>\n`,
    );
    return base;
  }

  it("finds every authored:<id> a text names, once each, and no other string", () => {
    expect(
      authoredSceneRefs(
        '<Visual scene="authored:kick-off-positions" /> "scene": "authored:kick-off-positions" authored:a-b',
      ),
    ).toEqual(["kick-off-positions", "a-b"]);
    expect(authoredSceneRefs("wyscout/v1-abc/scene.json, authored scenes, authored: x")).toEqual(
      [],
    );
  });

  it("the real scene file passes the Scene schema and integrity rules, kind authored", () => {
    const scene = readAuthoredScene(repo, "kick-off-positions") as { kind: string };
    expect(scene.kind).toBe("authored");
    expect(discoverAuthoredSceneIds(repo)).toContain("kick-off-positions");
  });

  it("returns the scene module for a scene an included lesson names", () => {
    const { load } = hooksOf(treeWith("kick-off-positions"), false);
    const code = load(`${SCENE_VIRTUAL_PREFIX}kick-off-positions`);
    expect(code.startsWith("export default ")).toBe(true);
    expect(JSON.parse(code.slice("export default ".length).trim().replace(/;$/, "")).id).toBe(
      "kick-off-positions",
    );
  });

  it("throws for an unknown id and for a scene no included lesson names (no chunk, T-08-41)", () => {
    const named = hooksOf(treeWith("kick-off-positions"), false);
    expect(() => named.load(`${SCENE_VIRTUAL_PREFIX}no-such-scene`)).toThrow(
      /no included authored scene "no-such-scene"/,
    );
    const unnamed = hooksOf(treeWith(null), false);
    expect(() => unnamed.load(`${SCENE_VIRTUAL_PREFIX}kick-off-positions`)).toThrow(
      /no included authored scene "kick-off-positions"/,
    );
  });

  it("leaves a scene out of the loader map unless an included lesson names it; Vitest takes every scene", () => {
    const loaderMap = (base: string, test: boolean) =>
      hooksOf(base, test).load(AUTHORED_SCENES_VIRTUAL_ID);
    expect(loaderMap(treeWith("kick-off-positions"), false)).toContain(
      `"kick-off-positions": () => import("${SCENE_VIRTUAL_PREFIX}kick-off-positions")`,
    );
    expect(loaderMap(treeWith(null), false)).toBe("export const scenes = {\n\n};\n");
    expect(loaderMap(treeWith(null), true)).toContain("kick-off-positions");
  });

  it("stops the build on a scene that breaks the Scene schema, naming the file", () => {
    const base = treeWith("kick-off-positions");
    writeFileSync(join(base, "content", "scenes", "kick-off-positions.json"), '{"id":"x"}');
    expect(() => readAuthoredScene(base, "kick-off-positions")).toThrow(
      /content\/scenes\/kick-off-positions\.json: /,
    );
  });

  it("knows a scene file, and no other file of content/", () => {
    const at = (rel: string) => isAuthoredSceneFile(repo, join(repo, ...rel.split("/")));
    expect(at("content/scenes/kick-off-positions.json")).toBe(true);
    expect(at("content/scenes/deeper/x.json")).toBe(false);
    expect(at("content/glossary.json")).toBe(false);
  });

  it("creates no public/data/authored folder (ADR 0024)", () => {
    expect(existsSync(join(repo, "public", "data", "authored"))).toBe(false);
  });
});

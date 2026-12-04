// The authored-scenes rule beyond the one-line fixture (08-17 Task 2), on the pattern of
// watch-gym.test.ts: each row breaks a valid scene file, a lesson reference or a mission in one way,
// runs only the authored-scenes rule over the real shared inputs and asserts the printed line in the
// 08-UI-SPEC terminal wording. The wrong-kind case itself is the folder
// content/_fixtures/invalid/authored-scenes (the generic fixture test).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  loadAuthoredScenes,
  loadLesson,
  loadSharedInputs,
  parseAuthoredScene,
  parseMission,
} from "../context.ts";
import { formatIssue, type LessonInput, RULES, runRules } from "./index.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");
const shared = loadSharedInputs(ROOT);
const RULE = RULES.filter((r) => r.id === "authored-scenes");
const FILE = "content/scenes/kick-off-positions.json";
const TAIL =
  "Use kind authored, cite Law excerpts and reference it as authored:kick-off-positions.";

// biome-ignore lint/suspicious/noExplicitAny: rows edit untyped JSON copies of the file
type Doc = Record<string, any>;

const base: Doc = JSON.parse(readFileSync(join(ROOT, ...FILE.split("/")), "utf8"));

function sceneLines(doc: unknown | string, file = FILE): string[] {
  const text = typeof doc === "string" ? doc : JSON.stringify(doc, null, 2);
  return runRules(
    { ...shared, lessons: [], authoredScenes: [parseAuthoredScene(file, text)] },
    RULE,
  ).map(formatIssue);
}

const edit = (change: (d: Doc) => void): Doc => {
  const doc = structuredClone(base);
  change(doc);
  return doc;
};

describe("authored scene files", () => {
  it("the real scenes pass", () => {
    const scenes = loadAuthoredScenes(ROOT);
    expect(scenes.map((s) => s.file)).toContain(FILE);
    expect(runRules({ ...shared, lessons: [], authoredScenes: scenes }, RULE)).toEqual([]);
  });

  const rows: [string, (d: Doc) => void, string][] = [
    ["another kind", (d) => (d.kind = "board"), "has kind “board”, not authored"],
    [
      "an open-data source",
      (d) => (d.source.type = "open-data"),
      "has source type “open-data”, not authored",
    ],
    ["not shippable", (d) => (d.source.shippable = false), "is not shippable"],
    ["no Law excerpt cited", (d) => (d.source.sourceIds = []), "cites no Law excerpt"],
    [
      "a source without an excerpt",
      (d) => (d.source.sourceIds = ["src-ifab-laws-2026-27"]),
      "cites “src-ifab-laws-2026-27”, which is not an excerpt of the source registry",
    ],
    [
      "an unknown excerpt",
      (d) => (d.source.sourceIds = ["src-ifab-laws-2026-27#no-such-excerpt"]),
      "cites “src-ifab-laws-2026-27#no-such-excerpt”, which is not an excerpt of the source registry",
    ],
    [
      "an id that is not its file name",
      (d) => (d.id = "other-name"),
      "has id “other-name”, which differs from its file name “kick-off-positions.json”",
    ],
  ];
  for (const [name, change, problem] of rows) {
    it(`reports ${name}`, () => {
      const out = sceneLines(edit(change));
      const want = `authored-scenes: Authored scene “kick-off-positions” ${problem}. ${TAIL}`;
      expect(out.some((line) => line.startsWith(`${FILE}:`) && line.includes(want))).toBe(true);
    });
  }

  it("reports a file that is not JSON and a scene that breaks the schema", () => {
    expect(sceneLines("{ not json")[0]).toContain("is not valid JSON. ");
    const broken = sceneLines(edit((d) => delete d.frames));
    expect(broken.some((l) => l.includes("does not parse as a scene (/frames: "))).toBe(true);
  });
});

describe("lessons that name an authored scene", () => {
  const scenes = loadAuthoredScenes(ROOT);

  it("accepts a name that is a file of content/scenes", () => {
    const fx = loadLesson(ROOT, "content/_fixtures/fx-a-goal-in-ten-actions", true);
    const spec = structuredClone(fx.spec);
    if (!spec) throw new Error("fixture lesson has no spec");
    const step = spec.steps.find((s) => s.interaction?.id === "scene-playback");
    if (!step?.interaction) throw new Error("fixture has no scene-playback step");
    step.interaction.props = { scene: "authored:kick-off-positions" };
    const lesson: LessonInput = {
      ...fx,
      spec,
      specText: JSON.stringify(spec, null, 2),
    };
    const out = runRules({ ...shared, lessons: [lesson], authoredScenes: scenes }, RULE).map(
      formatIssue,
    );
    expect(out).toEqual([]);
  });

  it("reports a name with no scene file, in an interaction prop", () => {
    const fx = loadLesson(ROOT, "content/_fixtures/fx-a-goal-in-ten-actions", true);
    const spec = structuredClone(fx.spec);
    if (!spec) throw new Error("fixture lesson has no spec");
    const step = spec.steps.find((s) => s.interaction?.id === "scene-playback");
    if (!step?.interaction) throw new Error("fixture has no scene-playback step");
    step.interaction.props = { scene: "authored:no-such-scene" };
    const lesson: LessonInput = { ...fx, spec, specText: JSON.stringify(spec, null, 2) };
    const out = runRules({ ...shared, lessons: [lesson], authoredScenes: scenes }, RULE).map(
      formatIssue,
    );
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(
      "authored-scenes: Authored scene “no-such-scene” is not in content/scenes/. ",
    );
    expect(out[0]).toContain("reference it as authored:no-such-scene.");
  });
});

describe("a Watch Gym mission", () => {
  const mission = (fallbackScene: string) =>
    parseMission(
      "content/watch-gym/level-1/m-one/mission.json",
      JSON.stringify(
        {
          id: "m-one",
          media: {},
          fallback: {
            dataset: "wyscout",
            version: "v1-abc",
            scene: fallbackScene,
            window: [0, 12],
          },
        },
        null,
        2,
      ),
      false,
    );
  const run = (m: ReturnType<typeof mission>) =>
    runRules(
      { ...shared, lessons: [], missions: [m], authoredScenes: loadAuthoredScenes(ROOT) },
      RULE,
    ).map(formatIssue);

  it("never plays an authored scene", () => {
    const out = run(mission("kick-off-positions"));
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(
      "authored-scenes: Authored scene “kick-off-positions” is the media of Watch Gym mission “m-one”, and an authored scene is never a clip. ",
    );
  });

  it("plays published scenes as before", () => {
    expect(run(mission("wyscout-2499754-sane-goal"))).toEqual([]);
  });
});

// The watch-gym rule beyond the one-line fixture (08-07 Task 3), on the pattern of
// activities.test.ts: each row breaks a valid Level 1 mission in one way, serialises it with
// JSON.stringify(value, null, 2), runs only the watch-gym rule (and source-suitable for the source
// row) and asserts the printed lines in the 08-UI-SPEC terminal wording. The format case itself is
// the folder content/_fixtures/invalid/watch-gym--level-1 (the generic fixture test).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadMissions, loadSharedInputs, parseMission } from "../context.ts";
import { formatIssue, RULES, runRules } from "./index.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");
const shared = loadSharedInputs(ROOT);
const RULE = RULES.filter((r) => r.id === "watch-gym");
const WITH_SUITABLE = RULES.filter((r) => r.id === "watch-gym" || r.id === "source-suitable");
const FILE = "content/_fixtures/watch-gym/level-1/fx-wg-tap/mission.json";
const TAIL =
  "Level 1 needs one question asked before play, a 10–30 s window, format clip and a pitch answer kind.";

// biome-ignore lint/suspicious/noExplicitAny: rows edit untyped JSON copies of the file
type Doc = Record<string, any>;

const read = (name: string): Doc =>
  JSON.parse(
    readFileSync(
      join(ROOT, "content", "_fixtures", "watch-gym", "level-1", name, "mission.json"),
      "utf8",
    ),
  );
const base = read("fx-wg-tap");

function inputOf(doc: unknown, file = FILE) {
  const text = typeof doc === "string" ? doc : JSON.stringify(doc, null, 2);
  return parseMission(file, text, true);
}

function lines(doc: unknown, rules = RULE): string[] {
  return runRules({ ...shared, lessons: [], missions: [inputOf(doc)] }, rules).map(formatIssue);
}

/** The base mission with top-level fields changed. */
function edit(change: (d: Doc) => void): Doc {
  const doc = structuredClone(base) as Doc;
  change(doc);
  return doc;
}

/** Both reconstructions of a mission move together. */
function setWindow(d: Doc, window: [number, number]) {
  d.media.reconstruction.window = window;
  d.fallback.window = window;
}

/** `<file>:<line of the quoted needle> watch-gym: <message>` as the validator prints it. */
function printed(doc: Doc, needle: string, message: string): string {
  const text = JSON.stringify(doc, null, 2).split("\n");
  const at = text.findIndex((l) => l.includes(JSON.stringify(needle))) + 1;
  return `${FILE}:${at === 0 ? 1 : at} watch-gym: ${message}`;
}

const level1 = (id: string, problem: string) =>
  `Mission “${id}” is Level 1 but ${problem}. ${TAIL}`;

describe("watch-gym rule", () => {
  it("prints nothing for each Level 1 fixture mission", () => {
    for (const name of ["fx-wg-zone", "fx-wg-tap", "fx-wg-player"]) {
      expect(lines(read(name))).toEqual([]);
    }
  });

  it("prints nothing for the real tree and when there are no missions", () => {
    expect(runRules({ ...shared, lessons: [] }, RULE)).toEqual([]);
    expect(runRules({ ...shared, lessons: [], missions: [] }, RULE)).toEqual([]);
    expect(loadMissions(ROOT).map((m) => m.file)).toEqual([
      "content/watch-gym/level-1/wg1-city-liverpool-flank/mission.json",
      "content/watch-gym/level-1/wg1-city-liverpool-scorer/mission.json",
      "content/watch-gym/level-1/wg1-city-liverpool-shot-spot/mission.json",
      "content/_fixtures/watch-gym/level-1/fx-wg-player/mission.json",
      "content/_fixtures/watch-gym/level-1/fx-wg-tap/mission.json",
      "content/_fixtures/watch-gym/level-1/fx-wg-zone/mission.json",
    ]);
  });

  it("lets a Level 3 sequence with a choice question and two questions through", () => {
    const fixtures = JSON.parse(
      readFileSync(join(ROOT, "schemas", "fixtures", "watch-gym.fixtures.json"), "utf8"),
    ) as { valid: { name: string; doc: Doc }[] };
    const level3 = fixtures.valid.find((f) => f.name.startsWith("level-3"))?.doc;
    expect(level3).toBeDefined();
    expect(lines(level3)).toEqual([]);
  });

  it("names a second question", () => {
    const doc = edit((d) => {
      d.questions.push({ ...structuredClone(d.questions[0]), id: "second" });
    });
    expect(lines(doc)).toEqual([
      printed(doc, "questions", level1("fx-wg-tap", "it has 2 questions")),
    ]);
  });

  it("names a question asked after play begins", () => {
    const doc = edit((d) => {
      d.questions[0].askAt = 9;
    });
    expect(lines(doc)).toEqual([
      printed(
        doc,
        "askAt",
        level1("fx-wg-tap", "question “shot-spot” is asked at 9 s, not before play"),
      ),
    ]);
  });

  it("names a window of 9 s and one of 31 s", () => {
    const short = edit((d) => setWindow(d, [9.5, 18.5]));
    expect(lines(short)).toEqual([
      printed(short, "window", level1("fx-wg-tap", "its window is 9 s long")),
    ]);
    const long = edit((d) => setWindow(d, [0, 31]));
    expect(lines(long)).toEqual([
      printed(
        long,
        "window",
        level1("fx-wg-tap", "its window ends at 31 s, past the end of the 18.97 s scene"),
      ),
      printed(long, "window", level1("fx-wg-tap", "its window is 31 s long")),
    ]);
  });

  it("names a window that runs past the end of the scene", () => {
    const doc = edit((d) => setWindow(d, [10, 20]));
    expect(lines(doc)).toEqual([
      printed(
        doc,
        "window",
        level1("fx-wg-tap", "its window ends at 20 s, past the end of the 18.97 s scene"),
      ),
    ]);
  });

  it("names a window that ends before it starts", () => {
    const doc = edit((d) => setWindow(d, [15, 12]));
    expect(lines(doc)).toEqual([
      printed(doc, "window", level1("fx-wg-tap", "its window starts at 15 s and ends at 12 s")),
    ]);
  });

  it("names a choice question at Level 1", () => {
    const doc = edit((d) => {
      d.questions[0].answer = {
        kind: "choice",
        options: [
          { id: "a", label: "A" },
          { id: "b", label: "B" },
        ],
        answer: "a",
      };
    });
    expect(lines(doc)).toEqual([
      printed(
        doc,
        "kind",
        level1("fx-wg-tap", "question “shot-spot” uses the answer kind “choice”"),
      ),
    ]);
  });

  it("names a scene that is not in the catalog", () => {
    const doc = edit((d) => {
      d.media.reconstruction.scene = "no-such-scene";
      d.fallback.scene = "no-such-scene";
    });
    expect(lines(doc)).toEqual([
      printed(
        doc,
        "no-such-scene",
        "Mission “fx-wg-tap” points at scene “no-such-scene”, which is not in public/data/catalog.json. Run npm run data or fix the id.",
      ),
    ]);
  });

  it("names a dataset that may not ship", () => {
    const doc = edit((d) => {
      d.dataset = "statsbomb";
      d.league = "Premier League 2015/16";
    });
    expect(lines(doc)).toEqual([
      printed(
        doc,
        "dataset",
        level1("fx-wg-tap", "it names the dataset “statsbomb”, and only wyscout and dfl may ship"),
      ),
      printed(
        doc,
        "league",
        "Mission “fx-wg-tap” says “Premier League 2015/16” but its data is statsbomb. A clip built from non-PL data never uses PL wording (ADR 0008).",
      ),
    ]);
  });

  it("names Premier League wording on non-PL data", () => {
    const doc = edit((d) => {
      d.dataset = "dfl";
      d.league = "Premier League";
    });
    expect(lines(doc)).toEqual([
      printed(
        doc,
        "league",
        "Mission “fx-wg-tap” says “Premier League” but its data is dfl. A clip built from non-PL data never uses PL wording (ADR 0008).",
      ),
    ]);
  });

  it("refuses the reserved id own-clip", () => {
    const doc = edit((d) => {
      d.id = "own-clip";
    });
    expect(lines(doc)).toEqual([
      printed(
        doc,
        "own-clip",
        "Mission id “own-clip” is reserved for the Practise with your own clip page. Pick another id.",
      ),
    ]);
  });

  it("prints the exact UI-SPEC line for a missing reconstruction fallback", () => {
    const doc = edit((d) => {
      delete d.fallback;
    });
    expect(lines(doc)).toEqual([
      `${FILE}:1 watch-gym: Mission “fx-wg-tap” has no reconstruction fallback. Every mission needs one (ADR 0008).`,
    ]);
  });

  it("names a title, watch items, question and reveal over their word limits", () => {
    const doc = edit((d) => {
      d.title = "T".repeat(61);
      d.mission = ["one", "two", "three", "four"];
      d.questions[0].prompt = Array.from({ length: 21 }, (_, i) => `w${i}`).join(" ");
      d.questions[0].revealText = Array.from({ length: 41 }, (_, i) => `w${i}`).join(" ");
    });
    const out = lines(doc);
    expect(out.map((l) => l.replace(/^.*watch-gym: /, ""))).toEqual(
      expect.arrayContaining([
        level1("fx-wg-tap", "its title is 61 characters, the limit is 60"),
        level1("fx-wg-tap", "it has 4 watch items, the limit is 3"),
        level1("fx-wg-tap", "question “shot-spot” has 21 words, the limit is 20"),
        level1("fx-wg-tap", "the reveal of question “shot-spot” has 41 words, the limit is 40"),
      ]),
    );
    expect(out).toHaveLength(4);
  });

  it("names a watch item of more than 10 words", () => {
    const item = "one two three four five six seven eight nine ten eleven";
    const doc = edit((d) => {
      d.mission = [item];
    });
    expect(lines(doc)).toEqual([
      printed(doc, item, level1("fx-wg-tap", `watch item “${item}” has 11 words, the limit is 10`)),
    ]);
  });

  it("names a tap point that allows less than 3 m", () => {
    const doc = edit((d) => {
      d.questions[0].answer.tolerance = 2;
    });
    expect(lines(doc)).toEqual([
      printed(
        doc,
        "tolerance",
        level1(
          "fx-wg-tap",
          "question “shot-spot” allows only 2 m on its tap point, and needs at least 3 m",
        ),
      ),
    ]);
  });

  it("names a pick-player answer who is not in the scene or whose frame is outside the window", () => {
    const player = read("fx-wg-player");
    const nobody = structuredClone(player) as Doc;
    nobody.questions[0].answer.entity = "salah";
    expect(lines(nobody)).toEqual([
      printed(
        nobody,
        "salah",
        "Mission “fx-wg-player” question “last-pass” picks player “salah”, who is not in scene “wyscout-2499754-sane-goal”. Fix the id.",
      ),
    ]);
    const early = structuredClone(player) as Doc;
    early.questions[0].answer.at = 2;
    expect(lines(early)).toEqual([
      printed(
        early,
        "last-pass",
        "Mission “fx-wg-player” question “last-pass” freezes the frame at 2 s, outside its 6–18.97 s window. Move it inside the window.",
      ),
    ]);
  });

  it("names a source that is not in the registry", () => {
    const doc = edit((d) => {
      d.questions[0].sources = ["src-no-such-source"];
    });
    expect(lines(doc)).toEqual([
      printed(
        doc,
        "src-no-such-source",
        "Mission “fx-wg-tap” cites source “src-no-such-source”, which is not in research/SOURCE_REGISTRY.json. Fix the id.",
      ),
    ]);
  });

  it("hands a source that fails source-suitable to that rule", () => {
    const doc = edit((d) => {
      d.questions[0].sources = ["src-breakingthelines-watch-space"];
    });
    const out = lines(doc, WITH_SUITABLE);
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(`${FILE}:`);
    expect(out[0]).toContain(
      "source-suitable: Source “src-breakingthelines-watch-space” is marked unsuitable (gambling-promotion)",
    );
  });

  it("names a mission id that two files share", () => {
    const text = JSON.stringify(base, null, 2);
    const other = "content/_fixtures/watch-gym/level-1/fx-wg-copy/mission.json";
    const out = runRules(
      {
        ...shared,
        lessons: [],
        missions: [parseMission(FILE, text, true), parseMission(other, text, true)],
      },
      RULE,
    ).map(formatIssue);
    expect(out).toEqual([
      `${other}:3 watch-gym: Mission “fx-wg-tap” is also defined in ${FILE}. Mission ids are unique.`,
    ]);
  });

  it("names two questions with one id", () => {
    const doc = edit((d) => {
      d.level = 3;
      d.format = "sequence";
      d.questions.push(structuredClone(d.questions[0]));
      d.questions[1].askAt = 12;
    });
    const out = lines(doc);
    expect(out).toEqual([
      printed(
        doc,
        "shot-spot",
        "Mission “fx-wg-tap” has two questions with the id “shot-spot”. Question ids are unique.",
      ),
    ]);
  });

  it("reports a file that breaks its schema in another way once, by field", () => {
    const doc = edit((d) => {
      delete d.credits;
    });
    const out = lines(doc);
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(
      `${FILE}:1 watch-gym: ${FILE} does not match schemas/watch-gym.schema.json: credits: `,
    );
    expect(out[0]).toContain("Fix the file, then validate again.");
  });

  it("reports a file that is not JSON once", () => {
    expect(lines("{ not json")).toEqual([
      `${FILE}:1 watch-gym: ${FILE} does not match schemas/watch-gym.schema.json: it is not valid JSON. Fix the file, then validate again.`,
    ]);
  });
});

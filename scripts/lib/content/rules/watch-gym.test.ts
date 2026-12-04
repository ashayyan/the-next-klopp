// The watch-gym rule beyond the one-line fixture (08-07 Task 3), on the pattern of
// activities.test.ts: each row breaks a valid Level 1 mission in one way, serialises it with
// JSON.stringify(value, null, 2), runs only the watch-gym rule (and source-suitable for the source
// row) and asserts the printed lines in the 08-UI-SPEC terminal wording. The format case itself is
// the folder content/_fixtures/invalid/watch-gym--level-1 (the generic fixture test).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Mission } from "../../../../src/schemas/watchGym.ts";
import { missionClaims } from "../contentClaims.ts";
import { contentFileSha256 } from "../contentHash.ts";
import { loadLesson, loadMissions, loadSharedInputs, parseMission } from "../context.ts";
import { resolveSource } from "./claims.ts";
import { formatIssue, type LessonInput, RULES, runRules } from "./index.ts";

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
      "content/watch-gym/level-1/wg1-arsenal-leicester-cross-taker/mission.json",
      "content/watch-gym/level-1/wg1-chelsea-united-corner-spot/mission.json",
      "content/watch-gym/level-1/wg1-chelsea-united-free-kick-spot/mission.json",
      "content/watch-gym/level-1/wg1-city-liverpool-flank/mission.json",
      "content/watch-gym/level-1/wg1-city-liverpool-scorer/mission.json",
      "content/watch-gym/level-1/wg1-city-liverpool-shot-spot/mission.json",
      "content/watch-gym/level-1/wg1-united-city-shot-inside-box/mission.json",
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

// The trust path of a mission (08-15, D-26, ADR 0017): a shippable or shipped mission needs a current
// record from a verifier who is not the author, on Opus, covering every claim, all supported.
describe("watch-gym-verified rule", () => {
  const VERIFIED = RULES.filter((r) => r.id === "watch-gym-verified");
  const REAL = "content/watch-gym/level-1/wg1-city-liverpool-shot-spot/mission.json";
  const RECORD = "content/watch-gym/level-1/wg1-city-liverpool-shot-spot/verification.json";
  const real: Doc = JSON.parse(readFileSync(join(ROOT, REAL), "utf8"));
  const TAIL_V = "A separate verifier must record it first.";

  const statusOf = (status: string): Doc => ({ ...structuredClone(real), status });

  /** A record that passes: one supported claim per claim of the mission, as the verifier helper writes it. */
  function goodRecord(doc: Doc, change: (r: Doc) => void = () => {}): Doc {
    const mission = doc as Mission;
    const record: Doc = {
      file: REAL,
      contentSha256: contentFileSha256("watch-gym", mission),
      author: mission.author,
      verifier: "gsd-verifier/08-21",
      verifierModel: "claude-opus-5-5",
      verifiedAt: "2026-11-29T12:00:00Z",
      claims: missionClaims(mission).map((c) => ({
        claimId: c.claimId,
        sourceId: c.sourceIds[0],
        url: resolveSource(c.sourceIds[0] as string, shared)?.url,
        read: "automated-fetch",
        fetchedAt: "2026-11-29T10:00:00Z",
        excerptSha256: "a".repeat(64),
        excerpt: "A short note of our own.",
        verdict: "supported",
      })),
    };
    change(record);
    return record;
  }

  function run(doc: Doc, record: Doc | null): string[] {
    const text = JSON.stringify(doc, null, 2);
    const input = parseMission(
      REAL,
      text,
      false,
      record === null ? null : { file: RECORD, text: JSON.stringify(record, null, 2) },
    );
    return runRules({ ...shared, lessons: [], missions: [input] }, VERIFIED).map(formatIssue);
  }

  it("prints nothing for a draft mission, with or without a record", () => {
    expect(run(statusOf("draft"), null)).toEqual([]);
    expect(run(statusOf("review"), null)).toEqual([]);
  });

  it("prints nothing for the real tree", () => {
    expect(runRules({ ...shared, lessons: [] }, VERIFIED)).toEqual([]);
  });

  it("names a shippable and a shipped mission that has no record, in the UI-SPEC wording", () => {
    const doc = statusOf("shippable");
    const at = JSON.stringify(doc, null, 2)
      .split("\n")
      .findIndex((l) => l.includes('"status"'));
    expect(run(doc, null)).toEqual([
      `${REAL}:${at + 1} watch-gym-verified: Mission “wg1-city-liverpool-shot-spot” is shippable but has no current verification record. ${TAIL_V}`,
    ]);
    expect(run(statusOf("shipped"), null)[0]).toContain(
      "Mission “wg1-city-liverpool-shot-spot” is shipped but has no current verification record.",
    );
  });

  it("lets a current record by another verifier on Opus through, and a status flip keeps it current", () => {
    const record = goodRecord(statusOf("shippable"));
    expect(run(statusOf("shippable"), record)).toEqual([]);
    expect(run(statusOf("shipped"), record)).toEqual([]);
  });

  it("reports a record that is not valid, once", () => {
    const out = run(statusOf("shippable"), { file: REAL });
    expect(out).toHaveLength(1);
    expect(out[0]).toContain("its verification.json is not a valid record");
  });

  it("stales the record when the mission changes after it was verified, whichever field", () => {
    const record = goodRecord(statusOf("shippable"));
    for (const change of [
      (d: Doc) => {
        d.questions[0].revealText = "Another reveal.";
      },
      (d: Doc) => {
        d.questions[0].answer.x = 98;
      },
      (d: Doc) => {
        d.mission[0] = "Watch something else.";
      },
    ]) {
      const doc = statusOf("shippable");
      change(doc);
      const out = run(doc, record);
      expect(out.some((l) => l.includes("changed after it was verified"))).toBe(true);
    }
  });

  it("names a verifier who is the author or shares the author's role", () => {
    for (const verifier of [real.author, "gsd-executor/08-21"]) {
      const record = goodRecord(statusOf("shippable"), (r) => {
        r.verifier = verifier;
      });
      const out = run(statusOf("shippable"), record);
      expect(out).toHaveLength(1);
      expect(out[0]).toContain("was verified by its own author");
      expect(out[0]).toContain(RECORD);
    }
  });

  it("names a verifier model that is not Opus", () => {
    const record = goodRecord(statusOf("shippable"), (r) => {
      r.verifierModel = "claude-sonnet-5-5";
    });
    const out = run(statusOf("shippable"), record);
    expect(out).toHaveLength(1);
    expect(out[0]).toContain("was not verified by Opus");
  });

  it("names a record that is for another file", () => {
    const other = "content/watch-gym/level-1/wg1-city-liverpool-flank/mission.json";
    const record = goodRecord(statusOf("shippable"), (r) => {
      r.file = other;
    });
    expect(run(statusOf("shippable"), record).join("\n")).toContain(
      `its verification.json is for “${other}”`,
    );
  });

  it("names an unverified claim, a stale claim, an unsupported claim and a claim nobody read", () => {
    const dropped = goodRecord(statusOf("shippable"), (r) => {
      r.claims = r.claims.filter((c: Doc) => c.claimId !== "shot-spot/reveal");
    });
    expect(run(statusOf("shippable"), dropped).join("\n")).toContain(
      "has an unverified claim “shot-spot/reveal”",
    );
    const extra = goodRecord(statusOf("shippable"), (r) => {
      r.claims.push({ ...r.claims[0], claimId: "shot-spot/old-claim" });
    });
    expect(run(statusOf("shippable"), extra).join("\n")).toContain(
      "has a stale claim “shot-spot/old-claim” in verification.json",
    );
    const unsupported = goodRecord(statusOf("shippable"), (r) => {
      r.claims[3].verdict = "unsupported";
    });
    expect(run(statusOf("shippable"), unsupported).join("\n")).toContain(
      "has an unsupported claim “shot-spot/question”",
    );
    const notRead = goodRecord(statusOf("shippable"), (r) => {
      const c = r.claims[1];
      r.claims[1] = {
        claimId: c.claimId,
        sourceId: c.sourceId,
        url: c.url,
        read: "not-read",
        verdict: "unsupported",
      };
    });
    expect(run(statusOf("shippable"), notRead).join("\n")).toContain(
      "a claim “watch-items/1” that no verifier has read",
    );
  });

  it("names a claim recorded against a source the mission does not cite", () => {
    const record = goodRecord(statusOf("shippable"), (r) => {
      r.claims[3].sourceId = "src-ifab-laws-2026-27";
      r.claims[3].url = resolveSource("src-ifab-laws-2026-27", shared)?.url;
    });
    expect(run(statusOf("shippable"), record).join("\n")).toContain(
      "records source “src-ifab-laws-2026-27” for “shot-spot/question”",
    );
  });
});

// A lesson step that plays a mission must name one that exists at Level 1, and a shipped lesson one that
// is shipped, so no learner opens a clip the build left out (08-15).
describe("watch-gym-clip rule", () => {
  const CLIP = RULES.filter((r) => r.id === "watch-gym-clip");
  const fx = loadLesson(ROOT, "content/_fixtures/fx-pitch-tools", true);

  function lessonNaming(missionId: string, status: string): LessonInput {
    const spec = structuredClone(fx.spec);
    if (spec === null) throw new Error("fixture lesson has no spec");
    spec.status = status as typeof spec.status;
    const step = spec.steps.find((s) => s.interaction?.id === "watch-gym-clip");
    if (step?.interaction === undefined) throw new Error("fixture lesson has no clip step");
    step.interaction.props = { missionId };
    return { ...fx, spec, specText: JSON.stringify(spec, null, 2) };
  }

  const mission = (id: string, status: string, level = 1): Doc => {
    const d = structuredClone(read("fx-wg-tap"));
    d.id = id;
    d.status = status;
    d.level = level;
    return d;
  };
  const inputs = (...docs: Doc[]) =>
    docs.map((d) =>
      parseMission(
        `content/watch-gym/level-${d.level}/${d.id}/mission.json`,
        JSON.stringify(d),
        false,
      ),
    );

  function lines(lesson: LessonInput, ...docs: Doc[]): string[] {
    return runRules({ ...shared, lessons: [lesson], missions: inputs(...docs) }, CLIP).map(
      formatIssue,
    );
  }

  it("prints nothing for the real tree and for a lesson naming a mission that exists", () => {
    expect(runRules({ ...shared, lessons: [fx] }, CLIP)).toEqual([]);
    expect(lines(lessonNaming("m-one", "draft"), mission("m-one", "draft"))).toEqual([]);
    expect(lines(lessonNaming("m-one", "shippable"), mission("m-one", "draft"))).toEqual([]);
  });

  it("names a mission that does not exist, and one that is not Level 1", () => {
    const out = lines(lessonNaming("m-missing", "draft"), mission("m-one", "draft"));
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(
      "Step “do-watch-a-clip” plays mission “m-missing”, which is not a Level 1 mission.",
    );
    const level3 = lines(lessonNaming("m-three", "draft"), mission("m-three", "draft", 3));
    expect(level3).toHaveLength(1);
    expect(level3[0]).toContain("which is not a Level 1 mission");
  });

  it("names a shipped lesson that plays a mission that is not shipped, and passes a shipped one", () => {
    const out = lines(lessonNaming("m-one", "shipped"), mission("m-one", "shippable"));
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(
      "Lesson “fx-pitch-tools” is shipped but its step “do-watch-a-clip” plays mission “m-one”, which is shippable.",
    );
    expect(lines(lessonNaming("m-one", "shipped"), mission("m-one", "shipped"))).toEqual([]);
  });
});

// The chapters and chapter-end rules beyond the two one-line fixtures (08-14 Task 2), on the pattern
// of activities.test.ts: each row breaks a valid chapters file in one way, serialises it with
// JSON.stringify(value, null, 2), runs only the two chapter rules over the real lessons and asserts
// the printed lines in the 08-UI-SPEC terminal wording. The unknown-lesson and unknown-mission
// cases themselves are the folders content/_fixtures/invalid/chapters and chapter-end.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chapterClaims } from "../contentClaims.ts";
import { chapterSha256 } from "../contentHash.ts";
import { CHAPTERS_PATH, loadContext, parseChapters } from "../context.ts";
import { resolveSource } from "./claims.ts";
import { formatIssue, type LessonInput, type MissionInput, RULES, runRules } from "./index.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");
const real = loadContext(ROOT);
const CHAPTER_RULES = RULES.filter((r) => r.id === "chapters" || r.id === "chapter-end");
const SUITABLE = RULES.filter((r) => r.id === "source-suitable");
const base = JSON.parse(real.chapters?.text ?? "{}");

// biome-ignore lint/suspicious/noExplicitAny: rows edit untyped JSON copies of the file
type Doc = Record<string, any>;

const END = {
  missionId: "m-one",
  task: { prompt: "Write two sentences about how big a pitch is." },
  scout: {
    prompt: "Watch one clip and say how wide the pitch looks.",
    modelAnswer: [
      {
        text: "The touchlines are longer than the goal lines.",
        sources: ["src-ifab-laws-2026-27"],
      },
      { text: "The pitch is a rectangle.", sources: ["src-ifab-laws-2026-27"] },
    ],
  },
};

const mission = (id: string, extra: Doc = {}): MissionInput => ({
  file: `content/watch-gym/level-1/${id}/mission.json`,
  text: JSON.stringify({
    id,
    level: 1,
    concepts: ["pitch-dimensions"],
    status: "shipped",
    ...extra,
  }),
  data: null,
  fixture: false,
});

/** A copy of a real lesson with its spec changed, as one more lesson of the tree. */
function lessonWith(id: string, change: Doc): LessonInput {
  const lesson = real.lessons.find((l) => l.spec?.id === "pitch-dimensions") as LessonInput;
  return { ...lesson, spec: { ...(lesson.spec as object), id, ...change } as LessonInput["spec"] };
}

function run(doc: unknown, extra: Partial<typeof real> = {}, rules = CHAPTER_RULES): string[] {
  const text = typeof doc === "string" ? doc : JSON.stringify(doc, null, 2);
  const ctx = { ...real, chapters: parseChapters(CHAPTERS_PATH, text), ...extra };
  return runRules(ctx, rules).map(formatIssue);
}

/**
 * The file with a first chapter that is complete: its three lessons are shipped (pitch-dimensions
 * with the golden lesson, pitch-markings and pitch-areas with 08-26) and each teaches its concept.
 */
function complete(end?: Doc): Doc {
  return {
    schemaVersion: 1,
    track: "t01-the-game",
    chapterCount: 6,
    chapters: [
      {
        id: "the-pitch",
        title: "The pitch",
        concepts: ["pitch-dimensions", "pitch-markings", "pitch-areas"],
        lessons: ["pitch-dimensions", "pitch-markings", "pitch-areas"],
        ...(end === undefined ? {} : { end }),
      },
    ],
  };
}

const at = (doc: unknown, needle: string) =>
  JSON.stringify(doc, null, 2)
    .split("\n")
    .findIndex((l) => l.includes(`"${needle}"`)) + 1;

describe("chapters rule", () => {
  it("prints nothing for the real tree", () => {
    expect(runRules(real, CHAPTER_RULES)).toEqual([]);
  });

  it("prints nothing when the tree has no chapters file", () => {
    expect(runRules({ ...real, chapters: null }, CHAPTER_RULES)).toEqual([]);
  });

  it("names a lesson id that does not exist", () => {
    const doc = structuredClone(base) as Doc;
    doc.chapters[0].lessons.push("no-such-lesson");
    expect(run(doc)).toEqual([
      `${CHAPTERS_PATH}:${at(doc, "no-such-lesson")} chapters: Chapter “the-pitch” lists lesson “no-such-lesson”, which does not exist. Fix the id in content/tracks/t01-the-game/chapters.json.`,
    ]);
  });

  it("names a lesson that is not a Track 1 lesson", () => {
    const doc = structuredClone(base) as Doc;
    doc.chapters[0].lessons.push("the-lesson-loop");
    expect(run(doc)).toEqual([
      `${CHAPTERS_PATH}:${at(doc, "the-lesson-loop")} chapters: Chapter “the-pitch” lists lesson “the-lesson-loop”, which is not a Track 1 lesson. Fix the id in content/tracks/t01-the-game/chapters.json.`,
    ]);
  });

  it("names a chapter id that equals a lesson id", () => {
    const doc = structuredClone(base) as Doc;
    doc.chapters[0].id = "pitch-dimensions";
    const out = run(doc);
    expect(out).toHaveLength(1);
    expect(out[0]).toContain("Chapter “pitch-dimensions” has the same id as a lesson.");
  });

  it("names a lesson concept that is not a concept of its chapter", () => {
    const doc = structuredClone(base) as Doc;
    doc.chapters[0].concepts = ["pitch-markings", "pitch-areas"];
    expect(run(doc)).toEqual([
      `${CHAPTERS_PATH}:${at(doc, "pitch-dimensions")} chapters: Lesson “pitch-dimensions” teaches “pitch-dimensions”, which is not one of the concepts of chapter “the-pitch”. Add it to the chapter or fix the lesson.`,
    ]);
  });

  it("names a chapter concept that is not a Track 1 concept", () => {
    const doc = structuredClone(base) as Doc;
    doc.chapters[0].concepts.push("the-lesson-loop");
    const out = run(doc);
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(
      "lists concept “the-lesson-loop”, which is not a Track 1 concept of research/concept-map.json",
    );
  });

  it("reports a Track 1 concept taught by two lessons", () => {
    const twin = lessonWith("pitch-twin", { status: "draft" });
    const out = run(base, { lessons: [...real.lessons, twin] });
    expect(out).toEqual([
      `${CHAPTERS_PATH}:${at(base, "pitch-dimensions")} chapters: Track 1 concept “pitch-dimensions” is in no shipped lesson, or in two. Each concept belongs to exactly one lesson.`,
    ]);
  });

  it("reports a Track 1 concept in two chapters", () => {
    const doc = structuredClone(base) as Doc;
    doc.chapters.push({
      id: "the-twin",
      title: "Twin",
      concepts: ["pitch-areas"],
      lessons: ["pitch-areas"],
    });
    // pitch-areas ships (08-26), so the twin chapter is complete and the chapter-end rule asks it for a
    // wrap-up too; this row is about the chapters rule only.
    const out = run(doc).filter((l) => l.includes(" chapters: "));
    expect(out).toHaveLength(1);
    expect(out[0]).toContain("Track 1 concept “pitch-areas” is in no shipped lesson, or in two.");
  });

  it("reports every concept of the concept map that no chapter holds once the file is complete", () => {
    const doc = structuredClone(base) as Doc;
    doc.chapterCount = doc.chapters.length;
    const out = run(doc);
    const track1 = real.conceptMap.concepts.filter((c) => c.track === "t01-the-game");
    const held = new Set(doc.chapters.flatMap((c: Doc) => c.concepts));
    const missing = track1.filter((c) => !held.has(c.id));
    expect(missing.length).toBeGreaterThan(0);
    expect(out).toHaveLength(missing.length);
    expect(out.every((l) => l.startsWith(`${CHAPTERS_PATH}:1 chapters: Track 1 concept “`))).toBe(
      true,
    );
    expect(out.join("\n")).not.toContain("“pitch-dimensions”");
  });

  it("does not ask for the other concepts while the file lists fewer chapters than it will have", () => {
    expect(run(base)).toEqual([]);
  });

  it("reports a shippable or shipped Track 1 lesson that sits in no chapter", () => {
    const loose = lessonWith("pitch-loose", { status: "shippable", concepts: ["scoring-a-goal"] });
    const out = run(base, { lessons: [...real.lessons, loose] });
    expect(out).toContain(
      `${CHAPTERS_PATH}:1 chapters: Lesson “pitch-loose” is shippable but is in no chapter. Add it to a chapter in content/tracks/t01-the-game/chapters.json.`,
    );
  });

  it("leaves a draft lesson alone, and a fixture lesson of the valid fixtures", () => {
    const draft = lessonWith("pitch-draft", { status: "draft", concepts: ["offside-position"] });
    expect(run(base, { lessons: [...real.lessons, draft] })).toEqual([]);
    const fixture = { ...lessonWith("fx-pitch-x", { status: "shippable" }), fixture: true };
    expect(
      run(base, { lessons: [...real.lessons, { ...fixture, dir: "content/_fixtures/fx-x" }] }),
    ).toEqual([]);
  });

  it("reports a file that breaks the schema once, in plain words", () => {
    const doc = structuredClone(base) as Doc;
    doc.track = "t02-language-of-space";
    const out = run(doc);
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(`${CHAPTERS_PATH}:1 chapters: ${CHAPTERS_PATH} does not match`);
    expect(out[0]).toContain("track");
  });

  it("reports text that is not JSON", () => {
    expect(run("{ nope")).toEqual([
      `${CHAPTERS_PATH}:1 chapters: ${CHAPTERS_PATH} does not match schemas/chapters.schema.json: it is not valid JSON. Fix the file, then validate again.`,
    ]);
  });
});

describe("chapter-end rule", () => {
  const missions = [mission("m-one")];
  const withEnd = (change: Doc = {}) => {
    const doc = complete({ ...structuredClone(END), ...change });
    return doc;
  };
  /**
   * The doc plus the real Chapter 2 entry, wrap-up included: its four lessons ship with 08-28, and a
   * shipped lesson that sits in no chapter is an issue of the chapters rule. Only the rows that expect
   * no issue at all at the whole-tree level need it; they also pass the real missions.
   */
  const withChapter2 = (doc: Doc): Doc => ({
    ...doc,
    chapters: [
      ...doc.chapters,
      structuredClone(base.chapters.find((c: Doc) => c.id === "the-match-and-its-officials")),
    ],
  });
  const lines = (doc: Doc, extra: Partial<typeof real> = {}) =>
    run(doc, { missions, ...extra }).filter((l) => l.includes(" chapter-end: "));
  const missing = (field: string) =>
    `chapter-end: Chapter “the-pitch” wrap-up needs a clip, a task and a scout prompt with sources. Missing: ${field}.`;

  it("accepts a whole wrap-up", () => {
    expect(run(withChapter2(withEnd()), { missions: [...missions, ...real.missions] })).toEqual([]);
  });

  it("asks a complete chapter for its wrap-up", () => {
    const out = lines(complete(), { missions });
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(
      "Missing: the wrap-up block (a chapter with all its lessons shipped needs one).",
    );
  });

  it("does not ask for a wrap-up while the chapter is not complete", () => {
    // The real file's wrap-up names a real mission, so the tree's own missions are the ones to hand.
    expect(run(base, { missions: real.missions })).toEqual([]);
    const doc = complete();
    doc.chapters[0].concepts.push("offside-position");
    expect(lines(doc, { missions })).toEqual([]);
  });

  it("names a mission that does not exist", () => {
    const out = lines(withEnd({ missionId: "no-such" }), { missions });
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(missing("clip (mission “no-such” does not exist)"));
  });

  it("names a mission that is not Level 1", () => {
    const out = lines(withEnd(), { missions: [mission("m-one", { level: 2 })] });
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(missing("clip (mission “m-one” is not Level 1)"));
  });

  it("names a mission that shares no concept with the chapter", () => {
    const out = lines(withEnd(), {
      missions: [mission("m-one", { concepts: ["offside-position"] })],
    });
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(missing("clip (mission “m-one” shares no concept with the chapter)"));
  });

  it("wants the mission shipped once the chapter is", () => {
    const out = lines(withEnd(), { missions: [mission("m-one", { status: "shippable" })] });
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(missing("clip (mission “m-one” is not shipped; the chapter is)"));
    // A chapter still being written may point at a draft clip.
    const draft = structuredClone(withEnd());
    draft.chapters[0].concepts.push("offside-position");
    expect(lines(draft, { missions: [mission("m-one", { status: "draft" })] })).toEqual([]);
  });

  it("names a 26-word task prompt", () => {
    const prompt = Array.from({ length: 26 }, (_, i) => `w${i}`).join(" ");
    const out = lines(withEnd({ task: { prompt } }), { missions });
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(missing("task prompt (25 words or fewer; it has 26)"));
  });

  it("accepts a 25-word task prompt and a 30-word scout prompt", () => {
    const task = Array.from({ length: 25 }, (_, i) => `w${i}`).join(" ");
    const prompt = Array.from({ length: 30 }, (_, i) => `w${i}`).join(" ");
    const end = { task: { prompt: task }, scout: { ...END.scout, prompt } };
    expect(lines(withEnd(end), { missions })).toEqual([]);
  });

  it("names a 31-word scout prompt", () => {
    const prompt = Array.from({ length: 31 }, (_, i) => `w${i}`).join(" ");
    const out = lines(withEnd({ scout: { ...END.scout, prompt } }), { missions });
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(missing("scout prompt (30 words or fewer; it has 31)"));
  });

  it("names a model answer with one point", () => {
    const one = { ...END.scout, modelAnswer: [END.scout.modelAnswer[0]] };
    const out = lines(withEnd({ scout: one }), { missions });
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(missing("model answer (2 or 3 points; it has 1)"));
  });

  it("names a model answer with four points", () => {
    const four = {
      ...END.scout,
      modelAnswer: [...END.scout.modelAnswer, ...END.scout.modelAnswer],
    };
    const out = lines(withEnd({ scout: four }), { missions });
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(missing("model answer (2 or 3 points; it has 4)"));
  });

  it("names a model answer point that is too long, has no source, or cites an unknown one", () => {
    const long = Array.from({ length: 26 }, (_, i) => `w${i}`).join(" ");
    const points = [
      { text: long, sources: ["src-ifab-laws-2026-27"] },
      { text: "Short enough.", sources: [] },
      { text: "Also short.", sources: ["src-not-in-registry"] },
    ];
    const out = lines(withEnd({ scout: { ...END.scout, modelAnswer: points } }), { missions });
    expect(out).toHaveLength(3);
    expect(out[0]).toContain(missing("model answer point 1 (25 words or fewer; it has 26)"));
    expect(out[1]).toContain(missing("model answer point 2 (at least one source)"));
    expect(out[2]).toContain(
      missing(
        "model answer point 3 (source “src-not-in-registry” is not in research/SOURCE_REGISTRY.json)",
      ),
    );
  });

  it("leaves the unsuitable-source check to source-suitable, which reads the chapter file", () => {
    const registry = real.registry.map((e) =>
      e.id === "src-ifab-laws-2026-27" ? { ...e, unsuitable: "gambling-promotion" } : e,
    );
    const doc = withChapter2(withEnd());
    const all = [...missions, ...real.missions];
    expect(run(doc, { missions: all, registry })).toEqual([]);
    // The unsuitable id is cited elsewhere in the tree too; only the chapters file is asked about.
    const out = run(doc, { missions: all, registry }, SUITABLE).filter((l) =>
      l.startsWith(`${CHAPTERS_PATH}:`),
    );
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(`${CHAPTERS_PATH}:`);
    expect(out[0]).toContain(
      "source-suitable: Source “src-ifab-laws-2026-27” is marked unsuitable",
    );
  });

  it("checks a wrap-up that is written before its chapter is complete", () => {
    const doc = withEnd({ missionId: "no-such" });
    doc.chapters[0].concepts.push("offside-position");
    expect(lines(doc, { missions })).toHaveLength(1);
  });
});

// The trust path of a chapter wrap-up (08-19, D-22, ADR 0017): a chapter whose lessons are all shippable
// or shipped and that has an end block needs a current record from a verifier who is not its author,
// on Opus, for that chapter alone, covering the task, the scout prompt and every model-answer point.
describe("chapters-verified rule", () => {
  const VERIFIED = RULES.filter((r) => r.id === "chapters-verified");
  const RECORD = "content/tracks/t01-the-game/verification/the-pitch.json";
  const FILE = `${CHAPTERS_PATH}#the-pitch`;
  const TAIL = "A separate verifier must record it first.";
  const AUTHOR = "gsd-executor/08-19";

  /** The complete chapter of the file: its one lesson is shipped, it has an end block and an author. */
  function chapterDoc(change: (d: Doc) => void = () => {}): Doc {
    const doc = complete(structuredClone(END));
    doc.chapters[0].author = AUTHOR;
    change(doc);
    return doc;
  }

  /** A record that passes: one supported claim per claim of the chapter, as the verifier helper writes it. */
  function goodRecord(doc: Doc, change: (r: Doc) => void = () => {}): Doc {
    const chapter = doc.chapters[0];
    const record: Doc = {
      file: FILE,
      contentSha256: chapterSha256(chapter),
      author: chapter.author,
      verifier: "gsd-verifier/08-21",
      verifierModel: "claude-opus-5-5",
      verifiedAt: "2026-11-29T12:00:00Z",
      claims: chapterClaims(chapter).map((c) => ({
        claimId: c.claimId,
        sourceId: c.sourceIds[0],
        url: resolveSource(c.sourceIds[0] as string, real)?.url,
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

  function lines(doc: Doc, record: Doc | null, extra: Partial<typeof real> = {}): string[] {
    const chapters = parseChapters(
      CHAPTERS_PATH,
      JSON.stringify(doc, null, 2),
      record === null
        ? {}
        : { "the-pitch": { file: RECORD, text: JSON.stringify(record, null, 2) } },
    );
    return runRules({ ...real, chapters, ...extra }, VERIFIED).map(formatIssue);
  }

  it("prints nothing for the real tree and when the tree has no chapters file", () => {
    expect(runRules(real, VERIFIED)).toEqual([]);
    expect(runRules({ ...real, chapters: null }, VERIFIED)).toEqual([]);
  });

  it("names a chapter with all lessons shipped and no record, in the UI-SPEC wording", () => {
    const doc = chapterDoc();
    expect(lines(doc, null)).toEqual([
      `${CHAPTERS_PATH}:${at(doc, "the-pitch")} chapters-verified: Chapter “the-pitch” wrap-up has no current verification record. ${TAIL}`,
    ]);
  });

  it("needs no record while a lesson is still a draft, or when there is no end block", () => {
    const draft = lessonWith("pitch-draft", { status: "draft" });
    const doc = chapterDoc((d) => {
      d.chapters[0].lessons.push("pitch-draft");
      d.chapters[0].concepts.push("offside-position");
    });
    expect(lines(doc, null, { lessons: [...real.lessons, draft] })).toEqual([]);
    const noEnd = complete();
    noEnd.chapters[0].author = AUTHOR;
    expect(lines(noEnd, null)).toEqual([]);
  });

  it("asks for a record once every lesson is shippable", () => {
    const shippable = lessonWith("pitch-ready", { status: "shippable" });
    const doc = chapterDoc((d) => {
      d.chapters[0].lessons = ["pitch-ready"];
    });
    expect(lines(doc, null, { lessons: [...real.lessons, shippable] })).toHaveLength(1);
  });

  it("lets a current record by another verifier on Opus through", () => {
    const doc = chapterDoc();
    expect(lines(doc, goodRecord(doc))).toEqual([]);
  });

  it("keeps the record current when another chapter is added or edited", () => {
    const doc = chapterDoc();
    const record = goodRecord(doc);
    const next = structuredClone(doc);
    next.chapters.push({
      id: "the-ball",
      title: "The ball",
      concepts: ["pitch-areas"],
      lessons: ["pitch-areas"],
      end: { ...structuredClone(END), task: { prompt: "A different task." } },
    });
    const mine = (out: string[]) => out.filter((l) => l.includes("Chapter “the-pitch”"));
    expect(mine(lines(next, record))).toEqual([]);
    next.chapters[1].end.task.prompt = "Yet another task.";
    expect(mine(lines(next, record))).toEqual([]);
  });

  it("reports a record that is not valid, once", () => {
    const out = lines(chapterDoc(), { file: FILE });
    expect(out).toHaveLength(1);
    expect(out[0]).toContain("has a verification.json that is not a valid record");
  });

  it("stales the record when the chapter changes after it was verified, whichever part", () => {
    const record = goodRecord(chapterDoc());
    for (const change of [
      (d: Doc) => {
        d.chapters[0].end.task.prompt = "Write one more sentence.";
      },
      (d: Doc) => {
        d.chapters[0].end.scout.modelAnswer[0].text = "The pitch is a rectangle, always.";
      },
      (d: Doc) => {
        d.chapters[0].end.scout.modelAnswer[0].sources = ["src-ifab-offside"];
      },
      (d: Doc) => {
        d.chapters[0].title = "Pitch";
      },
    ]) {
      const out = lines(chapterDoc(change), record);
      expect(out.some((l) => l.includes("wrap-up changed after it was verified"))).toBe(true);
    }
  });

  it("names a verifier who is the author or shares the author role", () => {
    for (const verifier of [AUTHOR, "gsd-executor/08-21"]) {
      const doc = chapterDoc();
      const out = lines(
        doc,
        goodRecord(doc, (r) => {
          r.verifier = verifier;
        }),
      );
      expect(out).toHaveLength(1);
      expect(out[0]).toContain("wrap-up was verified by its own author");
      expect(out[0]).toContain(RECORD);
    }
  });

  it("names a verifier model that is not Opus", () => {
    const doc = chapterDoc();
    const out = lines(
      doc,
      goodRecord(doc, (r) => {
        r.verifierModel = "claude-sonnet-5-5";
      }),
    );
    expect(out).toHaveLength(1);
    expect(out[0]).toContain("wrap-up was not verified by Opus");
  });

  it("names a record that is for another chapter, and a chapter with no author", () => {
    const doc = chapterDoc();
    const other = `${CHAPTERS_PATH}#the-ball`;
    const wrongFile = goodRecord(doc, (r) => {
      r.file = other;
    });
    expect(lines(doc, wrongFile).join("\n")).toContain(`has a record for “${other}”`);
    const anon = chapterDoc((d) => {
      delete d.chapters[0].author;
    });
    const anonRecord = goodRecord(anon, (r) => {
      r.author = AUTHOR;
    });
    expect(lines(anon, anonRecord).join("\n")).toContain(
      "names no author, so a verifier cannot be told apart from it",
    );
  });

  it("names an unverified claim, a stale claim, an unsupported claim and a claim nobody read", () => {
    const doc = chapterDoc();
    const dropped = goodRecord(doc, (r) => {
      r.claims = r.claims.filter((c: Doc) => c.claimId !== "scout-answer/2");
    });
    expect(lines(doc, dropped).join("\n")).toContain("has an unverified claim “scout-answer/2”");
    const extra = goodRecord(doc, (r) => {
      r.claims.push({ ...r.claims[0], claimId: "scout-answer/9" });
    });
    expect(lines(doc, extra).join("\n")).toContain(
      "has a stale claim “scout-answer/9” in its record",
    );
    const unsupported = goodRecord(doc, (r) => {
      r.claims[2].verdict = "unsupported";
    });
    expect(lines(doc, unsupported).join("\n")).toContain(
      "has an unsupported claim “scout-answer/1”",
    );
    const notRead = goodRecord(doc, (r) => {
      const c = r.claims[1];
      r.claims[1] = {
        claimId: c.claimId,
        sourceId: c.sourceId,
        url: c.url,
        read: "not-read",
        verdict: "unsupported",
      };
    });
    expect(lines(doc, notRead).join("\n")).toContain(
      "a claim “scout-prompt” that no verifier has read",
    );
  });

  it("names a claim recorded against a source the claim does not cite", () => {
    const doc = chapterDoc();
    const record = goodRecord(doc, (r) => {
      r.claims[2].sourceId = "src-mastermindsite-how-i-watch";
      r.claims[2].url = resolveSource("src-mastermindsite-how-i-watch", real)?.url;
    });
    expect(lines(doc, record).join("\n")).toContain(
      "records source “src-mastermindsite-how-i-watch” for “scout-answer/1”",
    );
  });
});

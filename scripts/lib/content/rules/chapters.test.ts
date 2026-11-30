// The chapters and chapter-end rules beyond the two one-line fixtures (08-14 Task 2), on the pattern
// of activities.test.ts: each row breaks a valid chapters file in one way, serialises it with
// JSON.stringify(value, null, 2), runs only the two chapter rules over the real lessons and asserts
// the printed lines in the 08-UI-SPEC terminal wording. The unknown-lesson and unknown-mission
// cases themselves are the folders content/_fixtures/invalid/chapters and chapter-end.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CHAPTERS_PATH, loadContext, parseChapters } from "../context.ts";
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

/** The file with a first chapter that is complete: its one lesson is shipped and teaches its one concept. */
function complete(end?: Doc): Doc {
  return {
    schemaVersion: 1,
    track: "t01-the-game",
    chapterCount: 6,
    chapters: [
      {
        id: "the-pitch",
        title: "The pitch",
        concepts: ["pitch-dimensions"],
        lessons: ["pitch-dimensions"],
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
    const out = run(doc);
    expect(out).toHaveLength(1);
    expect(out[0]).toContain("Track 1 concept “pitch-areas” is in no shipped lesson, or in two.");
  });

  it("reports every concept of the concept map that no chapter holds once the file is complete", () => {
    const doc = structuredClone(base) as Doc;
    doc.chapterCount = 1;
    const out = run(doc);
    const track1 = real.conceptMap.concepts.filter((c) => c.track === "t01-the-game");
    const missing = track1.filter((c) => !doc.chapters[0].concepts.includes(c.id));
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
    const draft = lessonWith("pitch-draft", { status: "draft", concepts: ["scoring-a-goal"] });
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
  const lines = (doc: Doc, extra: Partial<typeof real> = {}) =>
    run(doc, { missions, ...extra }).filter((l) => l.includes(" chapter-end: "));
  const missing = (field: string) =>
    `chapter-end: Chapter “the-pitch” wrap-up needs a clip, a task and a scout prompt with sources. Missing: ${field}.`;

  it("accepts a whole wrap-up", () => {
    expect(run(withEnd(), { missions })).toEqual([]);
  });

  it("asks a complete chapter for its wrap-up", () => {
    const out = lines(complete(), { missions });
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(
      "Missing: the wrap-up block (a chapter with all its lessons shipped needs one).",
    );
  });

  it("does not ask for a wrap-up while the chapter is not complete", () => {
    expect(run(base, { missions })).toEqual([]);
    const doc = complete();
    doc.chapters[0].concepts.push("pitch-areas");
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
    const out = lines(withEnd(), { missions: [mission("m-one", { concepts: ["pitch-areas"] })] });
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(missing("clip (mission “m-one” shares no concept with the chapter)"));
  });

  it("wants the mission shipped once the chapter is", () => {
    const out = lines(withEnd(), { missions: [mission("m-one", { status: "shippable" })] });
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(missing("clip (mission “m-one” is not shipped; the chapter is)"));
    // A chapter still being written may point at a draft clip.
    const draft = structuredClone(withEnd());
    draft.chapters[0].concepts.push("pitch-areas");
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
    const doc = withEnd();
    expect(run(doc, { missions, registry })).toEqual([]);
    // The unsuitable id is cited elsewhere in the tree too; only the chapters file is asked about.
    const out = run(doc, { missions, registry }, SUITABLE).filter((l) =>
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
    doc.chapters[0].concepts.push("pitch-areas");
    expect(lines(doc, { missions })).toHaveLength(1);
  });
});

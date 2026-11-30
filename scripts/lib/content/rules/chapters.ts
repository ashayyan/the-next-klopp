// Chapter rules (D-02, D-03, D-21, D-22, ADR 0022): `chapters` and `chapter-end`. The Track 1
// chapter list content/tracks/t01-the-game/chapters.json is content, not code, so it is checked once
// per validation (`runOnce`), whatever the lessons.
//   chapters     every listed lesson exists and is a Track 1 lesson; a chapter id never equals a lesson
//                id; each lesson's concepts belong to its chapter's concepts; no Track 1 concept is in
//                two lessons or two chapters; every shippable or shipped Track 1 lesson sits in a
//                chapter; once the file lists `chapterCount` chapters, every Track 1 concept of the
//                concept map is in exactly one chapter.
//   chapter-end  a wrap-up names a Level 1 mission that shares a concept with the chapter, a task
//                prompt of at most 25 words, a scout prompt of at most 30 words and a model answer of
//                2-3 points of at most 25 words, each with registry sources (an unsuitable source is
//                the `source-suitable` rule, which also reads this file, ADR 0019). A chapter whose
//                lessons are all shipped and whose concepts are all taught must have a wrap-up, and
//                its mission must be shipped.
//   chapters-verified (08-19, D-22, ADR 0017) a chapter whose lessons are all shippable or shipped and
//                that has an end block needs a verification record, content/tracks/t01-the-game/
//                verification/<chapterId>.json, from a verifier who is not its author, on Opus, current for
//                that chapter alone (an edit to another chapter does not stale it), covering every claim
//                (the task, the scout prompt, each model-answer point), each supported and read. A chapter
//                with a draft lesson needs no record yet.
// The entries are read from the raw JSON, not from the parsed data, so a problem is reported by name
// ("Missing: task prompt") instead of as a schema failure. A file that breaks its schema in any other
// way is reported once, by `chapters`. Messages are the 08-UI-SPEC terminal copy. Fixtures other than
// the invalid-rule folders are not lessons of the track. Erasable TypeScript only.
import { chaptersSchema } from "../../../../src/schemas/chapters.ts";
import { isNotRead } from "../../../../src/schemas/contentVerification.ts";
import { asLessonClaim, chapterClaims } from "../contentClaims.ts";
import { chapterSha256 } from "../contentHash.ts";
import { resolveSource } from "./claims.ts";
import { isStudyLesson } from "./ids.ts";
import type { Issue, LessonInput, RuleContext, RuleEntry } from "./index.ts";
import {
  bindingProblems,
  contentReadProblem,
  excerptProblems,
  OPUS,
  recordTimeProblems,
  registryExcerptSha,
  sameActor,
} from "./shippable.ts";

const TRACK = "t01-the-game";
const FILE_HINT = "content/tracks/t01-the-game/chapters.json";

/** Wrap-up limits (08-UI-SPEC "Lengths that keep the scale honest", D-22). */
export const CHAPTER_END = {
  maxTaskWords: 25,
  maxScoutWords: 30,
  minPoints: 2,
  maxPoints: 3,
  maxPointWords: 25,
} as const;

type Raw = Record<string, unknown>;
const isObj = (v: unknown): v is Raw => v !== null && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);
const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
const words = (s: string): number => s.trim().split(/\s+/).filter(Boolean).length;

/** The first problem of a file that does not parse as a chapters file, in plain words. */
export function schemaProblem(text: string): string {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return "it is not valid JSON";
  }
  const parsed = chaptersSchema.safeParse(raw);
  if (parsed.success) return "it breaks the schema";
  const first = parsed.error.issues[0];
  const where = first?.path.join(".") ?? "";
  return `${where === "" ? "(root)" : where}: ${first?.message ?? "invalid"}`;
}

interface RawChapter {
  id: string;
  concepts: string[];
  lessons: string[];
  end: Raw | undefined;
}

interface RawFile {
  chapterCount: number | undefined;
  chapters: RawChapter[];
}

function readRaw(text: string): RawFile {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { chapterCount: undefined, chapters: [] };
  }
  const root = isObj(raw) ? raw : {};
  const list = Array.isArray(root.chapters) ? root.chapters : [];
  const chapters: RawChapter[] = [];
  for (const entry of list) {
    if (!isObj(entry)) continue;
    const id = str(entry.id);
    if (id === undefined) continue;
    chapters.push({
      id,
      concepts: strings(entry.concepts),
      lessons: strings(entry.lessons),
      end: isObj(entry.end) ? entry.end : undefined,
    });
  }
  const count = root.chapterCount;
  return { chapterCount: typeof count === "number" ? count : undefined, chapters };
}

/** 1-based line of the first `"needle"` in the file; `fallback` when absent. */
function lineOf(text: string, needle: string, fallback = 1): number {
  const quoted = JSON.stringify(needle);
  const at = text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .findIndex((l) => l.includes(quoted));
  return at === -1 ? fallback : at + 1;
}

/** The study lessons (see {@link isStudyLesson}) with a spec, by id. */
function scopedLessons(ctx: RuleContext): Map<string, LessonInput> {
  const out = new Map<string, LessonInput>();
  for (const lesson of ctx.lessons) {
    if (isStudyLesson(lesson) && lesson.spec) out.set(lesson.spec.id, lesson);
  }
  return out;
}

function chapters(ctx: RuleContext): Issue[] {
  const input = ctx.chapters;
  if (input === null) return [];
  const issues: Issue[] = [];
  const add = (line: number, message: string) =>
    issues.push({ file: input.file, line, ruleId: "chapters", message });
  try {
    JSON.parse(input.text);
  } catch {
    // Nothing else can be checked in text that is not JSON.
    add(
      1,
      `${input.file} does not match schemas/chapters.schema.json: ${schemaProblem(input.text)}. Fix the file, then validate again.`,
    );
    return issues;
  }
  const raw = readRaw(input.text);
  const allLessons = scopedLessons(ctx);
  const t1 = new Map([...allLessons].filter(([, l]) => l.spec?.track === TRACK));
  const conceptTrack = new Map(ctx.conceptMap.concepts.map((c) => [c.id, c.track]));

  const listed = new Set<string>();
  for (const chapter of raw.chapters) {
    const line = lineOf(input.text, chapter.id);
    if (allLessons.has(chapter.id)) {
      add(
        line,
        `Chapter “${chapter.id}” has the same id as a lesson. Chapter ids and lesson ids never match; rename the chapter in ${FILE_HINT}.`,
      );
    }
    for (const concept of chapter.concepts) {
      if (conceptTrack.get(concept) !== TRACK) {
        add(
          lineOf(input.text, concept, line),
          `Chapter “${chapter.id}” lists concept “${concept}”, which is not a Track 1 concept of research/concept-map.json. Fix the id in ${FILE_HINT}.`,
        );
      }
    }
    for (const id of chapter.lessons) {
      const at = lineOf(input.text, id, line);
      const lesson = allLessons.get(id);
      if (lesson === undefined) {
        add(
          at,
          `Chapter “${chapter.id}” lists lesson “${id}”, which does not exist. Fix the id in ${FILE_HINT}.`,
        );
        continue;
      }
      listed.add(id);
      if (lesson.spec?.track !== TRACK) {
        add(
          at,
          `Chapter “${chapter.id}” lists lesson “${id}”, which is not a Track 1 lesson. Fix the id in ${FILE_HINT}.`,
        );
        continue;
      }
      for (const concept of lesson.spec.concepts) {
        if (!chapter.concepts.includes(concept)) {
          add(
            at,
            `Lesson “${id}” teaches “${concept}”, which is not one of the concepts of chapter “${chapter.id}”. Add it to the chapter or fix the lesson.`,
          );
        }
      }
    }
  }

  // A concept is taught by one lesson only.
  const taughtBy = new Map<string, string[]>();
  for (const [id, lesson] of t1) {
    for (const concept of lesson.spec?.concepts ?? []) {
      taughtBy.set(concept, [...(taughtBy.get(concept) ?? []), id]);
    }
  }
  const coverageMessage = (concept: string) =>
    `Track 1 concept “${concept}” is in no shipped lesson, or in two. Each concept belongs to exactly one lesson.`;
  for (const [concept, ids] of taughtBy) {
    if (ids.length > 1) add(lineOf(input.text, concept), coverageMessage(concept));
  }
  // A concept sits in one chapter only.
  const inChapters = new Map<string, number>();
  for (const chapter of raw.chapters) {
    for (const concept of new Set(chapter.concepts)) {
      inChapters.set(concept, (inChapters.get(concept) ?? 0) + 1);
    }
  }
  for (const [concept, n] of inChapters) {
    if (n > 1) add(lineOf(input.text, concept), coverageMessage(concept));
  }
  // The list is complete: every Track 1 concept of the concept map is in a chapter.
  if (raw.chapterCount !== undefined && raw.chapters.length === raw.chapterCount) {
    for (const concept of ctx.conceptMap.concepts) {
      if (concept.track === TRACK && !inChapters.has(concept.id)) {
        add(1, coverageMessage(concept.id));
      }
    }
  }
  // A lesson that can ship sits in a chapter.
  for (const [id, lesson] of t1) {
    const status = lesson.spec?.status;
    if ((status === "shippable" || status === "shipped") && !listed.has(id)) {
      add(
        1,
        `Lesson “${id}” is ${status} but is in no chapter. Add it to a chapter in ${FILE_HINT}.`,
      );
    }
  }
  if (issues.length === 0 && input.data === null) {
    add(
      1,
      `${input.file} does not match schemas/chapters.schema.json: ${schemaProblem(input.text)}. Fix the file, then validate again.`,
    );
  }
  return issues;
}

interface MissionFacts {
  level: number | undefined;
  concepts: string[];
  status: string | undefined;
}

/** The facts of each mission file the wrap-up check needs, by mission id (raw JSON; a broken file has none). */
function missionFacts(ctx: RuleContext): Map<string, MissionFacts> {
  const out = new Map<string, MissionFacts>();
  for (const mission of ctx.missions) {
    let raw: unknown;
    try {
      raw = JSON.parse(mission.text);
    } catch {
      continue;
    }
    if (!isObj(raw)) continue;
    const id = str(raw.id);
    if (id === undefined) continue;
    out.set(id, {
      level: typeof raw.level === "number" ? raw.level : undefined,
      concepts: strings(raw.concepts),
      status: str(raw.status),
    });
  }
  return out;
}

function chapterEnd(ctx: RuleContext): Issue[] {
  const input = ctx.chapters;
  if (input === null) return [];
  const issues: Issue[] = [];
  const raw = readRaw(input.text);
  const lessons = scopedLessons(ctx);
  const missions = missionFacts(ctx);

  for (const chapter of raw.chapters) {
    const chapterLine = lineOf(input.text, chapter.id);
    const add = (line: number, field: string) =>
      issues.push({
        file: input.file,
        line,
        ruleId: "chapter-end",
        message: `Chapter “${chapter.id}” wrap-up needs a clip, a task and a scout prompt with sources. Missing: ${field}.`,
      });

    const taught = new Set<string>();
    let allShipped = chapter.lessons.length > 0;
    for (const id of chapter.lessons) {
      const lesson = lessons.get(id);
      if (lesson?.spec?.status !== "shipped") allShipped = false;
      for (const concept of lesson?.spec?.concepts ?? []) taught.add(concept);
    }
    const complete = allShipped && chapter.concepts.every((c) => taught.has(c));

    const end = chapter.end;
    if (end === undefined) {
      if (complete)
        add(chapterLine, "the wrap-up block (a chapter with all its lessons shipped needs one)");
      continue;
    }

    // The clip: a Level 1 mission that shares a concept with the chapter, shipped once the chapter is.
    const missionId = str(end.missionId);
    if (missionId === undefined || missionId === "") {
      add(chapterLine, "clip (no mission)");
    } else {
      const at = lineOf(input.text, missionId, chapterLine);
      const mission = missions.get(missionId);
      if (mission === undefined) {
        add(at, `clip (mission “${missionId}” does not exist)`);
      } else {
        if (mission.level !== 1) add(at, `clip (mission “${missionId}” is not Level 1)`);
        if (!mission.concepts.some((c) => chapter.concepts.includes(c))) {
          add(at, `clip (mission “${missionId}” shares no concept with the chapter)`);
        }
        if (complete && mission.status !== "shipped") {
          add(at, `clip (mission “${missionId}” is not shipped; the chapter is)`);
        }
      }
    }

    // The task and the scout prompt.
    const task = isObj(end.task) ? str(end.task.prompt) : undefined;
    if (task === undefined || task.trim() === "") {
      add(chapterLine, "task prompt");
    } else if (words(task) > CHAPTER_END.maxTaskWords) {
      add(
        lineOf(input.text, task, chapterLine),
        `task prompt (${CHAPTER_END.maxTaskWords} words or fewer; it has ${words(task)})`,
      );
    }
    const scout = isObj(end.scout) ? end.scout : {};
    const prompt = str(scout.prompt);
    if (prompt === undefined || prompt.trim() === "") {
      add(chapterLine, "scout prompt");
    } else if (words(prompt) > CHAPTER_END.maxScoutWords) {
      add(
        lineOf(input.text, prompt, chapterLine),
        `scout prompt (${CHAPTER_END.maxScoutWords} words or fewer; it has ${words(prompt)})`,
      );
    }

    // The model answer: 2-3 points, each short and with registry sources.
    const points = Array.isArray(scout.modelAnswer) ? scout.modelAnswer : [];
    if (points.length < CHAPTER_END.minPoints || points.length > CHAPTER_END.maxPoints) {
      add(
        chapterLine,
        `model answer (${CHAPTER_END.minPoints} or ${CHAPTER_END.maxPoints} points; it has ${points.length})`,
      );
    }
    points.forEach((point, i) => {
      const n = i + 1;
      const body = isObj(point) ? point : {};
      const text = str(body.text);
      const at = text === undefined ? chapterLine : lineOf(input.text, text, chapterLine);
      if (text === undefined || text.trim() === "") {
        add(at, `model answer point ${n} (its text)`);
      } else if (words(text) > CHAPTER_END.maxPointWords) {
        add(
          at,
          `model answer point ${n} (${CHAPTER_END.maxPointWords} words or fewer; it has ${words(text)})`,
        );
      }
      const sources = strings(body.sources);
      if (sources.length === 0) add(at, `model answer point ${n} (at least one source)`);
      for (const source of sources) {
        if (resolveSource(source, ctx) === undefined) {
          add(
            lineOf(input.text, source, at),
            `model answer point ${n} (source “${source}” is not in research/SOURCE_REGISTRY.json)`,
          );
        }
      }
    });
  }
  return issues;
}

// --- The trust path of a chapter wrap-up (08-19, D-22, ADR 0017) --------------------------------

const VERIFIED_ID = "chapters-verified";

/** The `file` a chapter's record must name. */
const recordTarget = (chapterId: string): string => `${FILE_HINT}#${chapterId}`;

/**
 * Gate on a chapter whose lessons are all `shippable` or `shipped` and that has an end block: a
 * verification record from a verifier who is not the author, for the wrap-up as it is now, on Opus,
 * covering every claim, each supported and read (the watch-gym-verified pattern). A chapter with a draft
 * lesson needs no record yet. Messages read
 * `Chapter “<id>” wrap-up <problem>. A separate verifier must record it first.`
 */
function chaptersVerified(ctx: RuleContext): Issue[] {
  const input = ctx.chapters;
  if (input === null || input.data === null) return [];
  const lessons = scopedLessons(ctx);
  const issues: Issue[] = [];
  for (const chapter of input.data.chapters) {
    if (chapter.end === undefined || chapter.lessons.length === 0) continue;
    const ready = chapter.lessons.every((id) => {
      const status = lessons.get(id)?.spec?.status;
      return status === "shippable" || status === "shipped";
    });
    if (!ready) continue;

    const chapterLine = lineOf(input.text, chapter.id);
    const gate = (file: string, line: number, problem: string) =>
      issues.push({
        file,
        line,
        ruleId: VERIFIED_ID,
        message: `Chapter “${chapter.id}” wrap-up ${problem}. A separate verifier must record it first.`,
      });

    const found = input.verification?.[chapter.id] ?? null;
    if (found === null) {
      gate(input.file, chapterLine, "has no current verification record");
      continue;
    }
    const record = found.record;
    if (record === null) {
      gate(found.file, 1, "has a verification.json that is not a valid record");
      continue;
    }
    const at = (needle: string) => lineOf(found.text, needle);

    if (record.file !== recordTarget(chapter.id)) {
      gate(found.file, at("file"), `has a record for “${record.file}”`);
    }
    if (chapter.author === undefined) {
      gate(input.file, chapterLine, "names no author, so a verifier cannot be told apart from it");
    } else if (
      sameActor(record.verifier, chapter.author) ||
      sameActor(record.verifier, record.author)
    ) {
      gate(found.file, at("verifier"), "was verified by its own author");
    }
    if (record.contentSha256 !== chapterSha256(chapter)) {
      gate(input.file, chapterLine, "changed after it was verified");
    }
    if (!OPUS.test(record.verifierModel)) {
      gate(found.file, at("verifierModel"), "was not verified by Opus");
    }
    for (const t of recordTimeProblems(record)) {
      gate(found.file, t.claimId === null ? at("verifiedAt") : at(t.claimId), t.message);
    }

    const claims = chapterClaims(chapter);
    const recorded = new Map(record.claims.map((c) => [c.claimId, c]));
    for (const claim of claims) {
      if (!recorded.has(claim.claimId)) {
        gate(input.file, chapterLine, `has an unverified claim “${claim.claimId}”`);
      }
    }
    const byId = new Map(claims.map((c) => [c.claimId, c]));
    for (const rec of record.claims) {
      const claim = byId.get(rec.claimId);
      if (claim === undefined) {
        gate(found.file, at(rec.claimId), `has a stale claim “${rec.claimId}” in its record`);
        continue;
      }
      // How the source was read: not at all, or by a fetch its terms forbid (ADR 0017).
      const readProblem = contentReadProblem(rec, ctx);
      if (readProblem !== null) gate(found.file, at(rec.claimId), `has ${readProblem}`);
      if (rec.verdict !== "supported" && !isNotRead(rec)) {
        gate(
          found.file,
          at(rec.claimId),
          `has ${rec.verdict === "unsupported" ? "an unsupported" : "a contested"} claim “${rec.claimId}”`,
        );
      }
      for (const problem of bindingProblems(asLessonClaim(claim), rec, ctx)) {
        gate(found.file, at(rec.claimId), problem);
      }
      if (isNotRead(rec)) continue;
      // The 25-word cap and the quoting licence hold for a record however it was written.
      for (const message of excerptProblems(rec, ctx)) {
        issues.push({ file: found.file, line: at(rec.claimId), ruleId: VERIFIED_ID, message });
      }
      if (
        rec.excerptId !== undefined &&
        registryExcerptSha(rec.sourceId, rec.excerptId, ctx) !== rec.excerptSha256
      ) {
        gate(
          found.file,
          at(rec.claimId),
          `has an excerpt for “${rec.claimId}” that does not match registry excerpt “${rec.excerptId}”`,
        );
      }
    }
  }
  return issues;
}

const none = (): Issue[] => [];

export const chaptersRules: readonly RuleEntry[] = [
  { id: "chapters", run: none, runOnce: chapters },
  { id: "chapter-end", run: none, runOnce: chapterEnd },
  { id: VERIFIED_ID, run: none, runOnce: chaptersVerified },
];

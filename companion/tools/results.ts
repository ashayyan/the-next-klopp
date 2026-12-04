// What the page sends back for a tool call, checked, and the words the learner reads (BUD-03,
// CONTEXT D-03, D-04). Every read result names the origin it came from (localhost and the Vercel
// site are separate databases). The reply on the tool path is written here from the checked fields
// and the service's own lesson catalogue, never by the model, so it cannot invent a fact about the
// learner or a football fact. The model only sees `modelView`: ids, counts and days, never the
// learner's own note text. No result has an "overdue" field and no line counts missed days (no
// guilt, PROG-03).
import { stripInvisible } from "../grounding/scan.ts";
import { type Catalogue, stepHeading, trackLabel } from "./catalogue.ts";
import type { ToolArgs, ToolName } from "./defs.ts";

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;
const UNIT_KINDS = [
  "lesson-screen",
  "review",
  "short-session",
  "placement",
  "watch-gym",
  "chapter-end",
] as const;

export const LIMITS = { lessons: 200, topics: 5, skills: 5, attempts: 10, notes: 10 } as const;

export interface ProgressData {
  origin: string;
  today: string;
  lessons: { id: string; done: boolean; stepId?: string; updatedAt: string }[];
  lastStudyDay: string | null;
  lastUnit: {
    kind: (typeof UNIT_KINDS)[number];
    day: string;
    lessonId?: string;
    stepId?: string;
    count?: number;
  } | null;
  /** The page left older lessons out to fit the size limit. */
  truncated?: true;
}
export interface DueData {
  origin: string;
  today: string;
  due: number;
  topics: { lessonId: string; skills: string[] }[];
}
export interface QuizData {
  origin: string;
  attempts: { lessonId: string; itemId: string; correct: boolean; at: string }[];
}
export interface NotesData {
  origin: string;
  notes: { lessonId?: string; stepId?: string; createdAt: string; text: string }[];
  /** The page left older notes out to fit the size limit. */
  truncated?: true;
}
export type ReadData = ProgressData | DueData | QuizData | NotesData;

export type ActStatus = "done" | "declined" | "unknown-id" | "failed";
/** A checked page answer: a read's data, an action's status, or why there is none. */
export type ToolResult =
  | { status: "ok"; data: ReadData }
  | { status: ActStatus }
  | { status: "unavailable" }
  | { status: "no-answer" };

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);
const onlyKeys = (v: Rec, keys: readonly string[]) => Object.keys(v).every((k) => keys.includes(k));
const kebab = (v: unknown): v is string => typeof v === "string" && v.length <= 80 && KEBAB.test(v);
const day = (v: unknown): v is string => typeof v === "string" && DAY.test(v);
const instant = (v: unknown): v is string => typeof v === "string" && INSTANT.test(v);
const origin = (v: unknown): v is string =>
  typeof v === "string" && v.length <= 200 && /^https?:\/\/[^\s/]+$/.test(v);
const optKebab = (v: unknown) => v === undefined || kebab(v);
const list = (v: unknown, max: number): v is unknown[] => Array.isArray(v) && v.length <= max;

function progressOf(d: Rec): ProgressData | null {
  if (!onlyKeys(d, ["origin", "today", "lessons", "lastStudyDay", "lastUnit", "truncated"])) {
    return null;
  }
  if (d.truncated !== undefined && d.truncated !== true) return null;
  if (!origin(d.origin) || !day(d.today) || !list(d.lessons, LIMITS.lessons)) return null;
  if (d.lastStudyDay !== null && !day(d.lastStudyDay)) return null;
  const lessons: ProgressData["lessons"] = [];
  for (const l of d.lessons) {
    if (!isRec(l) || !onlyKeys(l, ["id", "done", "stepId", "updatedAt"])) return null;
    if (!kebab(l.id) || typeof l.done !== "boolean" || !optKebab(l.stepId)) return null;
    if (!instant(l.updatedAt)) return null;
    lessons.push({
      id: l.id,
      done: l.done,
      ...(l.stepId === undefined ? {} : { stepId: l.stepId as string }),
      updatedAt: l.updatedAt,
    });
  }
  let lastUnit: ProgressData["lastUnit"] = null;
  if (d.lastUnit !== null) {
    const u = d.lastUnit;
    if (!isRec(u) || !onlyKeys(u, ["kind", "day", "lessonId", "stepId", "count"])) return null;
    if (!(UNIT_KINDS as readonly unknown[]).includes(u.kind) || !day(u.day)) return null;
    if (!optKebab(u.lessonId) || !optKebab(u.stepId)) return null;
    if (u.count !== undefined && !(Number.isInteger(u.count) && (u.count as number) >= 0)) {
      return null;
    }
    lastUnit = {
      kind: u.kind as (typeof UNIT_KINDS)[number],
      day: u.day,
      ...(u.lessonId === undefined ? {} : { lessonId: u.lessonId as string }),
      ...(u.stepId === undefined ? {} : { stepId: u.stepId as string }),
      ...(u.count === undefined ? {} : { count: u.count as number }),
    };
  }
  return {
    origin: d.origin,
    today: d.today,
    lessons,
    lastStudyDay: (d.lastStudyDay as string | null) ?? null,
    lastUnit,
    ...(d.truncated === true ? { truncated: true as const } : {}),
  };
}

function dueOf(d: Rec): DueData | null {
  if (!onlyKeys(d, ["origin", "today", "due", "topics"])) return null;
  if (!origin(d.origin) || !day(d.today) || !list(d.topics, LIMITS.topics)) return null;
  if (!Number.isInteger(d.due) || (d.due as number) < 0 || (d.due as number) > 100_000) return null;
  const topics: DueData["topics"] = [];
  for (const t of d.topics) {
    if (!isRec(t) || !onlyKeys(t, ["lessonId", "skills"]) || !kebab(t.lessonId)) return null;
    if (!list(t.skills, LIMITS.skills) || !t.skills.every(kebab)) return null;
    topics.push({ lessonId: t.lessonId, skills: t.skills as string[] });
  }
  return { origin: d.origin, today: d.today, due: d.due as number, topics };
}

function quizOf(d: Rec): QuizData | null {
  if (!onlyKeys(d, ["origin", "attempts"]) || !origin(d.origin)) return null;
  if (!list(d.attempts, LIMITS.attempts)) return null;
  const attempts: QuizData["attempts"] = [];
  for (const a of d.attempts) {
    if (!isRec(a) || !onlyKeys(a, ["lessonId", "itemId", "correct", "at"])) return null;
    if (!kebab(a.lessonId) || !kebab(a.itemId) || typeof a.correct !== "boolean") return null;
    if (!instant(a.at)) return null;
    attempts.push({ lessonId: a.lessonId, itemId: a.itemId, correct: a.correct, at: a.at });
  }
  return { origin: d.origin, attempts };
}

function notesOf(d: Rec): NotesData | null {
  if (!onlyKeys(d, ["origin", "notes", "truncated"]) || !origin(d.origin)) return null;
  if (!list(d.notes, LIMITS.notes)) return null;
  if (d.truncated !== undefined && d.truncated !== true) return null;
  const notes: NotesData["notes"] = [];
  for (const n of d.notes) {
    if (!isRec(n) || !onlyKeys(n, ["lessonId", "stepId", "createdAt", "text"])) return null;
    if (!optKebab(n.lessonId) || !optKebab(n.stepId) || !instant(n.createdAt)) return null;
    if (typeof n.text !== "string" || n.text.length > 1000) return null;
    notes.push({
      ...(n.lessonId === undefined ? {} : { lessonId: n.lessonId as string }),
      ...(n.stepId === undefined ? {} : { stepId: n.stepId as string }),
      createdAt: n.createdAt,
      text: stripInvisible(n.text).replace(/\s+/g, " ").trim(),
    });
  }
  return { origin: d.origin, notes, ...(d.truncated === true ? { truncated: true as const } : {}) };
}

const ACT_STATUSES: readonly string[] = ["done", "declined", "unknown-id", "failed"];

/**
 * Check what the page posted for one call (`{status, data?}`), or null when it is not the agreed
 * shape for that tool. A read's data must name the same origin as the chat (`chatOrigin`, the
 * request's Origin header), so a result cannot claim another copy of the app.
 */
export function checkResult(
  name: ToolName,
  raw: unknown,
  chatOrigin: string | null,
): ToolResult | null {
  if (!isRec(raw) || !onlyKeys(raw, ["status", "data"])) return null;
  const read =
    name === "get_progress" ||
    name === "get_due_cards" ||
    name === "get_quiz_results" ||
    name === "get_confusion_notes";
  if (raw.status === "unavailable" && raw.data === undefined) return { status: "unavailable" };
  if (!read) {
    if (raw.data !== undefined || !ACT_STATUSES.includes(String(raw.status))) return null;
    return { status: raw.status as ActStatus };
  }
  if (raw.status !== "ok" || !isRec(raw.data)) return null;
  const data =
    name === "get_progress"
      ? progressOf(raw.data)
      : name === "get_due_cards"
        ? dueOf(raw.data)
        : name === "get_quiz_results"
          ? quizOf(raw.data)
          : notesOf(raw.data);
  if (data === null) return null;
  if (chatOrigin !== null && data.origin !== chatOrigin) return null;
  return { status: "ok", data };
}

// ---- words ---------------------------------------------------------------------------------------

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "2026-12-03" gives "3 December"; another year adds it ("3 December 2025"). */
export function dayWords(key: string, today?: string): string {
  const [y, m, d] = key.split("-").map(Number) as [number, number, number];
  const base = `${d} ${MONTHS[m - 1] ?? ""}`;
  return today?.startsWith(`${y}-`) ? base : `${base} ${y}`;
}

/** "http://localhost:4176" gives "localhost:4176"; null gives "this device". */
export function originLabel(value: string | null): string {
  if (value === null) return "this device";
  try {
    return new URL(value).host || value;
  } catch {
    return value;
  }
}

const quoted = (text: string) => `“${text}”`;
const titleOf = (catalogue: Catalogue, id: string | undefined) =>
  id === undefined ? null : (catalogue.byId.get(id)?.title ?? null);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function lessonAt(catalogue: Catalogue, lessonId: string, stepId: string | undefined): string {
  const title = quoted(titleOf(catalogue, lessonId) ?? lessonId);
  const heading = stepId ? stepHeading(catalogue, lessonId, stepId) : null;
  return heading ? `${title}, at the step ${quoted(heading)}` : title;
}

/** Up to this many finished or started lessons are named; more are counted by track. */
const LISTED_LESSONS = 4;

function renderProgress(d: ProgressData, catalogue: Catalogue): string {
  const where = `From your progress (${originLabel(d.origin)}):`;
  const known = d.lessons.filter((l) => catalogue.byId.has(l.id));
  if (known.length === 0 && d.lastUnit === null && d.lastStudyDay === null) {
    return `${where} nothing is saved yet in this copy of the app.`;
  }
  const parts: string[] = [];
  const newest = [...known].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const u = d.lastUnit;
  let lastLesson: string | null = null;
  if (u?.kind === "lesson-screen" && u.lessonId && catalogue.byId.has(u.lessonId)) {
    lastLesson = u.lessonId;
    parts.push(
      `you last studied ${lessonAt(catalogue, u.lessonId, u.stepId)} on ${dayWords(u.day, d.today)}.`,
    );
  } else if (u && u.kind !== "lesson-screen") {
    const what = {
      review: `did a review${u.count ? ` (${plural(u.count, "card")})` : ""}`,
      "short-session": "did a short session",
      placement: "worked on Start Here",
      "watch-gym": "watched a Watch Gym clip",
      "chapter-end": "finished a chapter wrap-up",
    }[u.kind];
    parts.push(`you last ${what} on ${dayWords(u.day, d.today)}.`);
  } else if (newest[0]) {
    lastLesson = newest[0].id;
    parts.push(
      `you last studied ${lessonAt(catalogue, newest[0].id, newest[0].done ? undefined : newest[0].stepId)} on ${dayWords(newest[0].updatedAt.slice(0, 10), d.today)}.`,
    );
  }
  if (parts.length === 0 && d.lastStudyDay !== null) {
    parts.push(`you last studied on ${dayWords(d.lastStudyDay, d.today)}.`);
  }
  const current = newest.find((l) => !l.done);
  if (current) {
    parts.push(
      current.id === lastLesson
        ? "That lesson is not finished yet."
        : `You are partway through ${lessonAt(catalogue, current.id, current.stepId)}.`,
    );
  }
  const done = known.filter((l) => l.done);
  const started = known.filter((l) => !l.done);
  const named = (ls: typeof known) => {
    if (ls.length <= LISTED_LESSONS) {
      return ls.map((l) => quoted(titleOf(catalogue, l.id) ?? l.id)).join(", ");
    }
    const tracks = new Map<string, number>();
    for (const l of ls) {
      const label = trackLabel(catalogue.byId.get(l.id)?.track ?? "") ?? "Other";
      tracks.set(label, (tracks.get(label) ?? 0) + 1);
    }
    return `${plural(ls.length, "lesson")} (${[...tracks].map(([label, n]) => `${label}: ${n}`).join(", ")})`;
  };
  if (done.length > 0) parts.push(`Finished: ${named(done)}.`);
  if (started.length > 0) parts.push(`Started, not finished: ${named(started)}.`);
  if (d.truncated) parts.push("Your list is long, so older lessons are left out.");
  const [first = "", ...rest] = parts;
  return [`${where} ${first}`, ...rest].join(" ").trim();
}

function renderDue(d: DueData, catalogue: Catalogue): string {
  const where = `From your reviews (${originLabel(d.origin)}):`;
  if (d.due === 0) return `${where} nothing is due today.`;
  const topics = d.topics
    .map((t) => {
      const title = titleOf(catalogue, t.lessonId);
      if (title === null) return null;
      const skills = t.skills.map((s) => s.replace(/-/g, " "));
      return skills.length > 0 ? `${quoted(title)} (${skills.join(", ")})` : quoted(title);
    })
    .filter((t): t is string => t !== null);
  const head = `${where} ${plural(d.due, "card")} ${d.due === 1 ? "is" : "are"} due today.`;
  return topics.length > 0 ? `${head} Topics: ${[...new Set(topics)].join("; ")}.` : head;
}

function renderQuiz(d: QuizData, catalogue: Catalogue): string {
  const where = `From your quiz answers (${originLabel(d.origin)}):`;
  if (d.attempts.length === 0) return `${where} no quiz answers are saved yet.`;
  const right = d.attempts.filter((a) => a.correct).length;
  const wrong = d.attempts.length - right;
  const head = `${where} of your last ${plural(d.attempts.length, "answer")}, ${right} ${right === 1 ? "was" : "were"} right and ${wrong} ${wrong === 1 ? "was" : "were"} wrong.`;
  if (wrong === 0) return head;
  const counts = new Map<string, number>();
  for (const a of d.attempts.filter((x) => !x.correct)) {
    const title = titleOf(catalogue, a.lessonId) ?? a.lessonId;
    counts.set(title, (counts.get(title) ?? 0) + 1);
  }
  const where2 = [...counts].map(([t, n]) => `${quoted(t)} (${n})`).join(", ");
  return `${head} The wrong ones were in ${where2}.`;
}

/** At most this many notes are read out, each cut to this many characters. */
const NOTES_SHOWN = 5;
const NOTE_CHARS = 160;

function renderNotes(d: NotesData, catalogue: Catalogue): string {
  const where = `From your confusion notes (${originLabel(d.origin)}):`;
  if (d.notes.length === 0) return `${where} you have not saved any yet.`;
  const lines = d.notes.slice(0, NOTES_SHOWN).map((n, i) => {
    const text = n.text.length > NOTE_CHARS ? `${n.text.slice(0, NOTE_CHARS - 1)}…` : n.text;
    const at = n.lessonId ? ` In ${lessonAt(catalogue, n.lessonId, n.stepId)}:` : "";
    return `${i + 1}.${at} ${quoted(text)}`;
  });
  const more = d.notes.length > NOTES_SHOWN ? `\n…and ${d.notes.length - NOTES_SHOWN} more.` : "";
  const head =
    d.notes.length === 1
      ? "your one note."
      : `your newest ${Math.min(d.notes.length, NOTES_SHOWN)} notes.`;
  return `${where} ${head}\n${lines.join("\n")}${more}`;
}

const NO_READ =
  "I couldn't read your progress in this browser just now. Lessons still work as usual.";

/** The learner-facing line for one call and its result. */
export function renderResult(
  name: ToolName,
  args: ToolArgs,
  result: ToolResult,
  catalogue: Catalogue,
): string {
  if (result.status === "ok") {
    const d = result.data;
    if (name === "get_progress") return renderProgress(d as ProgressData, catalogue);
    if (name === "get_due_cards") return renderDue(d as DueData, catalogue);
    if (name === "get_quiz_results") return renderQuiz(d as QuizData, catalogue);
    return renderNotes(d as NotesData, catalogue);
  }
  if (result.status === "unavailable") return NO_READ;
  if (result.status === "no-answer") {
    return name.startsWith("get_") ? NO_READ : "The page didn't answer, so nothing changed.";
  }
  if (result.status === "unknown-id") return "I couldn't find that lesson in this copy of the app.";
  if (result.status === "failed") return "That didn't work this time, so nothing changed.";
  if (result.status === "declined") return "Okay, not now.";
  // done
  if (name === "open_lesson" && "id" in args) {
    return `Opening ${lessonAt(catalogue, args.id, args.stepId)}.`;
  }
  if (name === "start_review") return "Opening today's review.";
  if (name === "log_confusion" && "lessonId" in args) {
    return `Saved your note on ${lessonAt(catalogue, args.lessonId, args.stepId)}.`;
  }
  return "Done.";
}

/**
 * What the model may see of a result (for a second round, e.g. "open the lesson I was on"): ids,
 * flags, counts and days. Never the learner's note text, never a title from the page.
 */
export function modelView(name: ToolName, result: ToolResult): Record<string, unknown> {
  if (result.status !== "ok") return { status: result.status };
  const d = result.data;
  if (name === "get_progress") {
    const p = d as ProgressData;
    const newest = [...p.lessons].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const current = newest.find((l) => !l.done);
    return {
      today: p.today,
      lastUnit: p.lastUnit,
      currentLesson: current ? { id: current.id, stepId: current.stepId ?? null } : null,
      finished: p.lessons.filter((l) => l.done).map((l) => l.id),
      started: p.lessons.filter((l) => !l.done).map((l) => l.id),
    };
  }
  if (name === "get_due_cards") {
    const q = d as DueData;
    return { dueToday: q.due, lessons: q.topics.map((t) => t.lessonId) };
  }
  if (name === "get_quiz_results") {
    const q = d as QuizData;
    return { answers: q.attempts.map((a) => ({ lessonId: a.lessonId, correct: a.correct })) };
  }
  const n = d as NotesData;
  return { notes: n.notes.length, lessons: n.notes.map((x) => x.lessonId ?? null) };
}

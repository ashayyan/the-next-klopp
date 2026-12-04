// The page side of Libero's app tools (BUD-03, CONTEXT D-01, D-02). The learner's progress lives
// in this origin's IndexedDB, so the page runs every tool Libero asks for: the four reads answer at
// once from the store (no write, no queue start); the three actions are only planned here and run
// after the learner taps "yes" in the panel. Arguments are checked with zod (a test keeps these
// schemas equal to the service's JSON Schemas in companion/tools/defs.ts), and an id this build does
// not have is refused here, not by the model. Routes are built from checked ids only. Loaded with the
// lazy companion panel.
import { z } from "zod";
import { lessons as buildLessons, findLesson, type LessonSummary } from "../content/lessons.ts";
import { now } from "../progress/clock.ts";
import { dayKey } from "../progress/days.ts";
import { type BuildLesson, dueToday, inBuild } from "../progress/dueCards.ts";
import { lastUnitOf } from "../progress/homeSnapshot.ts";
import { getSetting, readQueue } from "../progress/settings.ts";
import { getProgressStore, type ProgressStore } from "../progress/store.ts";

const kebab = z
  .string()
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const none = z.strictObject({});

/** The argument schema of each tool (the contract with companion/tools/defs.ts). */
export const TOOL_ARGS = {
  get_progress: none,
  get_due_cards: none,
  get_quiz_results: none,
  get_confusion_notes: none,
  open_lesson: z.strictObject({ id: kebab, stepId: kebab.optional() }),
  start_review: none,
  log_confusion: z.strictObject({
    lessonId: kebab,
    stepId: kebab.optional(),
    text: z.string().min(1).max(1000),
  }),
} as const;

export type ToolName = keyof typeof TOOL_ARGS;
export const READ_TOOLS: readonly ToolName[] = [
  "get_progress",
  "get_due_cards",
  "get_quiz_results",
  "get_confusion_notes",
];

const CALL_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export interface ToolCall {
  callId: string;
  name: ToolName;
  /** Null when the arguments broke the schema: the call is answered as refused. */
  args: Record<string, unknown> | null;
  confirm: boolean;
}

/** A `tool_call` line of the chat stream, checked; null when it is not one. */
export function parseToolCall(line: unknown): ToolCall | null {
  if (typeof line !== "object" || line === null) return null;
  const { callId, name, args, confirm } = line as Record<string, unknown>;
  if (typeof callId !== "string" || !CALL_ID.test(callId)) return null;
  if (typeof name !== "string" || !Object.hasOwn(TOOL_ARGS, name)) return null;
  const tool = name as ToolName;
  const parsed = TOOL_ARGS[tool].safeParse(args ?? {});
  return {
    callId,
    name: tool,
    args: parsed.success ? (parsed.data as Record<string, unknown>) : null,
    // The page decides which calls need a tap: an action always does, whatever the line says.
    confirm: !READ_TOOLS.includes(tool) || confirm === true,
  };
}

/** What the page posts back for one call (companion/tools/results.ts checks it). */
export type ToolAnswer =
  | { status: "ok"; data: Record<string, unknown> }
  | { status: "unavailable" }
  | { status: "done" | "declined" | "unknown-id" | "failed" };

/** How the panel names a read in its small "Libero looked at" line. */
export const READ_LABELS: Record<string, string> = {
  get_progress: "your progress",
  get_due_cards: "your reviews",
  get_quiz_results: "your quiz answers",
  get_confusion_notes: "your confusion notes",
};

export interface ReadOptions {
  store?: ProgressStore;
  available?: readonly LessonSummary[];
  origin?: string;
}

const LIMITS = { lessons: 200, topics: 5, skills: 5, attempts: 10, notes: 10 } as const;
const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * The most bytes one answer may take (JSON, UTF-8). The service takes 64 KB (MAX_TOOL_RESULT_BYTES);
 * this leaves room for the call id and the wrapper. Past it the oldest lessons or notes are dropped
 * and the data says `truncated: true`, so the reply can say a long list was cut.
 */
export const MAX_ANSWER_BYTES = 56 * 1024;

const bytesOf = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).length;

/** Drop the oldest items (the lists are newest first) until the answer fits, and mark the cut. */
export function fitAnswer(answer: ToolAnswer, max = MAX_ANSWER_BYTES): ToolAnswer {
  if (answer.status !== "ok" || bytesOf(answer) <= max) return answer;
  const data = answer.data as { lessons?: unknown[]; notes?: unknown[] };
  const key = Array.isArray(data.lessons) ? "lessons" : Array.isArray(data.notes) ? "notes" : null;
  if (key === null) return { status: "unavailable" };
  const items = [...(data[key] as unknown[])];
  while (items.length > 0) {
    items.pop();
    const next = { status: "ok" as const, data: { ...answer.data, [key]: items, truncated: true } };
    if (bytesOf(next) <= max) return next;
  }
  return { status: "unavailable" };
}

/** Run one read against this origin's store. Never writes; a failed store reads as "unavailable". */
export async function runRead(name: ToolName, options: ReadOptions = {}): Promise<ToolAnswer> {
  return fitAnswer(await readOnce(name, options));
}

async function readOnce(name: ToolName, options: ReadOptions): Promise<ToolAnswer> {
  try {
    const store = options.store ?? (await getProgressStore());
    if (store.status !== "ready") return { status: "unavailable" };
    const available = options.available ?? buildLessons;
    const ids = new Set(available.map((l) => l.id));
    const origin = options.origin ?? globalThis.location.origin;
    const today = dayKey(now());
    if (name === "get_progress") {
      const [rows, days, unitRow] = await Promise.all([
        store.lessonProgress.toArray(),
        store.studyDays.toArray(),
        store.settings.get("lastUnit"),
      ]);
      const lessons = rows
        .filter((r) => ids.has(r.lessonId))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, LIMITS.lessons)
        .map((r) => ({
          id: r.lessonId,
          done: r.finishedAt !== undefined,
          ...(KEBAB.test(r.stepId) ? { stepId: r.stepId } : {}),
          updatedAt: r.updatedAt,
        }));
      const unit = lastUnitOf(unitRow);
      const lastUnit =
        unit === null
          ? null
          : {
              kind: unit.kind,
              day: unit.day,
              ...(unit.lessonId && ids.has(unit.lessonId) ? { lessonId: unit.lessonId } : {}),
              ...(unit.lessonId && ids.has(unit.lessonId) && unit.stepId && KEBAB.test(unit.stepId)
                ? { stepId: unit.stepId }
                : {}),
              ...(unit.count === undefined ? {} : { count: unit.count }),
            };
      const studied = days.filter((d) => d.units > 0).map((d) => d.day);
      return {
        status: "ok",
        data: { origin, today, lessons, lastStudyDay: studied.sort().at(-1) ?? null, lastUnit },
      };
    }
    if (name === "get_due_cards") {
      const cards = (await store.cards.toArray()).filter((c) =>
        inBuild(c, available as readonly BuildLesson[]),
      );
      const queue = await readQueue(store);
      let due: typeof cards;
      if (queue?.day === today) {
        // Today's queue is already set: what is left of it is what home shows.
        const left = new Set(queue.ids.filter((id) => !queue.answered.includes(id)));
        due = cards.filter((c) => left.has(c.cardId));
      } else {
        const cap = await getSetting("reviewCap", store);
        due = dueToday(cards, today)
          .sort((a, b) => a.dueDay.localeCompare(b.dueDay))
          .slice(0, cap);
      }
      const topics: { lessonId: string; skills: string[] }[] = [];
      for (const card of due) {
        const seen = topics.find((t) => t.lessonId === card.lessonId);
        const skills = card.skills.filter((s) => KEBAB.test(s) && s.length <= 80);
        if (seen) {
          for (const s of skills) {
            if (!seen.skills.includes(s) && seen.skills.length < LIMITS.skills) seen.skills.push(s);
          }
        } else if (topics.length < LIMITS.topics) {
          topics.push({ lessonId: card.lessonId, skills: skills.slice(0, LIMITS.skills) });
        }
      }
      return { status: "ok", data: { origin, today, due: due.length, topics } };
    }
    if (name === "get_quiz_results") {
      const attempts = (await store.attempts.toArray())
        .flatMap((a) =>
          (a.kind === "quiz" || a.kind === "review") &&
          ids.has(a.lessonId) &&
          typeof a.itemId === "string" &&
          KEBAB.test(a.itemId)
            ? [{ lessonId: a.lessonId, itemId: a.itemId, correct: a.correct, at: a.at }]
            : [],
        )
        .sort((a, b) => b.at.localeCompare(a.at))
        .slice(0, LIMITS.attempts);

      return { status: "ok", data: { origin, attempts } };
    }
    if (name === "get_confusion_notes") {
      const notes = (await store.feedback.toArray())
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, LIMITS.notes)
        .map((n) => {
          const known = n.lessonId !== undefined && ids.has(n.lessonId);
          return {
            ...(known ? { lessonId: n.lessonId } : {}),
            ...(known && n.stepId && KEBAB.test(n.stepId) ? { stepId: n.stepId } : {}),
            createdAt: n.createdAt,
            text: n.note.slice(0, 1000),
          };
        });
      return { status: "ok", data: { origin, notes } };
    }
    return { status: "unavailable" };
  } catch {
    return { status: "unavailable" };
  }
}

/** An action the learner is asked to confirm, built from checked ids only. */
export type ActionPlan =
  | { kind: "open"; href: string; title: string }
  | { kind: "review"; href: "/review" }
  | { kind: "note"; title: string; lessonId: string; stepId?: string; text: string }
  | { kind: "unknown" };

/** Plan one action; an id this build does not have is "unknown" (refused without asking). */
export function planAction(
  call: ToolCall,
  find: (id: string) => LessonSummary | undefined = findLesson,
): ActionPlan {
  if (call.args === null) return { kind: "unknown" };
  if (call.name === "start_review") return { kind: "review", href: "/review" };
  if (call.name === "open_lesson") {
    const { id, stepId } = call.args as { id: string; stepId?: string };
    const lesson = find(id);
    if (!lesson) return { kind: "unknown" };
    // A step the lesson does not have opens the lesson at its start.
    const step = stepId && lesson.steps.some((s) => s.id === stepId) ? stepId : null;
    return {
      kind: "open",
      href: `/learn/${lesson.id}${step ? `?step=${encodeURIComponent(step)}` : ""}`,
      title: lesson.title,
    };
  }
  if (call.name === "log_confusion") {
    const { lessonId, stepId, text } = call.args as {
      lessonId: string;
      stepId?: string;
      text: string;
    };
    const lesson = find(lessonId);
    if (!lesson) return { kind: "unknown" };
    const step = stepId && lesson.steps.some((s) => s.id === stepId) ? stepId : undefined;
    return {
      kind: "note",
      title: lesson.title,
      lessonId: lesson.id,
      ...(step ? { stepId: step } : {}),
      text,
    };
  }
  return { kind: "unknown" };
}

/** Save a planned note (after the learner's tap): the same feedback row as "I'm confused here". */
export async function saveNote(
  plan: Extract<ActionPlan, { kind: "note" }>,
  store?: ProgressStore,
): Promise<ToolAnswer> {
  try {
    // Loaded on the tap only, like the lesson's own "I'm confused here" button (ADR 0013).
    const { saveFeedbackAt } = await import("../progress/feedback.ts");
    await saveFeedbackAt(
      plan.text,
      {
        route: `/learn/${plan.lessonId}`,
        lessonId: plan.lessonId,
        ...(plan.stepId ? { stepId: plan.stepId } : {}),
      },
      store,
    );
    return { status: "done" };
  } catch {
    return { status: "failed" };
  }
}

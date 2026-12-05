// Every prediction and answer becomes one stored attempt (PROG-06, D-41), and the answer to a
// lock-in question also becomes a review card (D-27, PROG-02). One Dexie transaction holds the
// attempt, the card, its review log, the study day and `lastUnit` (T-06-29): either all of it is
// written or none. The scheduler is resolved BEFORE the transaction opens, because a Dexie
// transaction commits as soon as it awaits anything that is not Dexie (06-RESEARCH A1).
//
// A lock-in answer for a card that already exists (a lesson played again) is recorded as an attempt
// only: replaying a lesson cannot move a card's schedule. A do-stage or touch-stage answer is an
// attempt and never a card. Nothing here shows the learner a score (PROG-06 prohibition).
import type { AnswerReport } from "../interactions/types.ts";
import type { LessonSpec, LessonStage, QuizItem } from "../schemas/lesson.ts";
import { now } from "./clock.ts";
import { dayKey } from "./days.ts";
import type { AttemptRow, CardRow, SettingRow } from "./schema.ts";
import { queueOf } from "./settings.ts";
import { getProgressStore, type ProgressStore } from "./store.ts";
import { recordStudyUnit, wholeMs } from "./studyDays.ts";

/** The part of a lesson an answer needs. */
export type AnswerLesson = Pick<
  LessonSpec,
  "id" | "version" | "track" | "chapter" | "concepts" | "competencies" | "quiz"
>;

/** The part of a step an answer needs. */
export interface AnswerStep {
  id: string;
  stage: LessonStage;
  interaction?: { id: string } | undefined;
}

export interface RecordAnswerInput {
  lesson: AnswerLesson;
  step: AnswerStep;
  report: AnswerReport;
}

type AttemptKind = "predict" | "quiz" | "tap-pitch" | "arrange-shape";

/** The attempt kind each answering interaction writes. */
const KIND_OF: Readonly<Record<string, AttemptKind>> = {
  "predict-then-reveal": "predict",
  "quiz-choice": "quiz",
  "tap-pitch": "tap-pitch",
  "arrange-shape": "arrange-shape",
  "offside-line": "quiz",
};

const ITEM_TYPE: Readonly<Record<QuizItem["type"], CardRow["itemType"]>> = {
  choice: "choice",
  "tap-pitch": "tap-pitch",
  "arrange-shape": "arrange-shape",
};

/** `<lessonId>/<itemId>`: the card id of a lock-in quiz item. */
export function cardIdOf(lessonId: string, itemId: string): string {
  return `${lessonId}/${itemId}`;
}

/** The item's own skills, or the lesson's concepts plus competencies (D-41). */
export function skillsOf(lesson: AnswerLesson, item: QuizItem | undefined): string[] {
  const own = item?.skills;
  if (own && own.length > 0) return [...own];
  return [...new Set([...lesson.concepts, ...lesson.competencies])].slice(0, 20);
}

/** Drop the keys whose value is undefined, so a stored row carries only what was measured. */
function defined<T extends Record<string, unknown>>(row: T): T {
  return Object.fromEntries(Object.entries(row).filter(([, v]) => v !== undefined)) as T;
}

function attemptOf(
  kind: AttemptKind,
  input: RecordAnswerInput,
  skills: string[],
  at: string,
): AttemptRow {
  const { lesson, step, report } = input;
  const shared = {
    lessonId: lesson.id,
    lessonVersion: lesson.version,
    stepId: step.id,
    itemId: report.itemId,
    stage: step.stage,
    skills,
    correct: report.correct,
    ms: wholeMs(report.ms),
    at,
  };
  switch (kind) {
    case "predict":
    case "quiz":
      return defined({
        ...shared,
        kind,
        choiceId: report.choiceId,
        predictionText: report.predictionText,
      });
    case "tap-pitch":
      return defined({ ...shared, kind, errorM: report.errorM, tap: report.tap });
    case "arrange-shape":
      return defined({
        ...shared,
        kind,
        errorM: report.errorM,
        errorsM: report.errorsM,
        positions: report.positions,
      });
  }
}

type Outcome = Awaited<ReturnType<typeof import("./fsrs.ts")["answerCard"]>>;

/**
 * Store one answer. Resolves `{ cardCreated }`; rejects when the store fails (the caller drops it:
 * the lesson never stops for storage). `store` is for tests; the app uses the page store.
 */
export async function recordAnswer(
  input: RecordAnswerInput,
  store?: ProgressStore,
): Promise<{ cardCreated: boolean }> {
  const { lesson, step, report } = input;
  const kind = step.interaction ? KIND_OF[step.interaction.id] : undefined;
  if (!kind) return { cardCreated: false };

  const target = store ?? (await getProgressStore());
  const item = report.itemId ? lesson.quiz.find((q) => q.id === report.itemId) : undefined;
  const skills = skillsOf(lesson, item);
  const instant = now();
  const today = dayKey(instant);
  const attempt = attemptOf(kind, input, skills, instant.toISOString());

  // A card only for a lock-in question that has none yet, and never for an item that opts out of
  // reviews with `review: false` (D-13, the app tour). Computed before the transaction opens.
  const cardId = item ? cardIdOf(lesson.id, item.id) : undefined;
  const reviewable = item?.type !== "choice" || item.review !== false;
  let outcome: Outcome | undefined;
  if (
    step.stage === "lock-in" &&
    item &&
    reviewable &&
    cardId &&
    !(await target.cards.get(cardId))
  ) {
    const { answerCard } = await import("./fsrs.ts");
    outcome = await answerCard(
      undefined,
      {
        cardId,
        lessonId: lesson.id,
        itemId: item.id,
        itemType: ITEM_TYPE[item.type],
        track: lesson.track,
        chapter: lesson.chapter,
        skills,
      },
      report.correct,
      today,
      instant,
    );
  }

  return target.transaction(async (tx) => {
    await tx.attempts.add(attempt);
    let cardCreated = false;
    // Checked again inside: a second tab or a double press may have made the card meanwhile.
    if (outcome && !(await tx.cards.get(outcome.card.cardId))) {
      await tx.cards.put(outcome.card);
      await tx.reviewLogs.add(outcome.log);
      cardCreated = true;
    }
    await recordStudyUnit("lesson-screen", report.ms, tx, {
      lessonId: lesson.id,
      stepId: step.id,
    });
    return { cardCreated };
  });
}

export interface RecordReviewInput {
  /** The stored card being reviewed. */
  card: CardRow;
  item: QuizItem;
  lesson: AnswerLesson;
  /** What the learner answered; a pitch or choice check. */
  correct: boolean;
  /** "Show the answer" was pressed: the review is graded Again whatever `correct` says (D-26). */
  shown: boolean;
  /** The option chosen, for a choice item. */
  choiceId?: string;
  /** The gap in metres of a pitch item. */
  errorM?: number;
  ms: number;
}

/**
 * The queue setting with `id` added to its answered list, or null when there is nothing to change.
 * Synchronous on purpose: it runs inside a Dexie transaction, where an extra async layer around a
 * store read ends the transaction early (PrematureCommitError).
 */
function withAnswered(
  row: SettingRow | undefined,
  today: string,
  id: string,
): { row: SettingRow; count: number } | null {
  const value = queueOf(row);
  if (!value || value.day !== today || !value.ids.includes(id)) return null;
  const answered = value.answered.includes(id) ? value.answered : [...value.answered, id];
  return { row: { key: "queue", value: { ...value, answered } }, count: answered.length };
}

/**
 * Store one review answer (D-26, D-34): the FSRS review (Good only when correct and not shown, else
 * Again; nothing shows the learner the rating), its log with `shown`, an attempt of kind "review"
 * with the item type, the study unit of the day and the id added to the day's queue, in one
 * transaction. The scheduler is resolved before it opens. If the card was reviewed elsewhere in the
 * meantime (a second tab), its schedule is left alone and the attempt is still kept. Rejects when the
 * store fails; the caller drops it, because a review never stops for storage.
 */
export async function recordReview(input: RecordReviewInput, store?: ProgressStore): Promise<void> {
  const { card, item, lesson, correct, shown } = input;
  const target = store ?? (await getProgressStore());
  const instant = now();
  const today = dayKey(instant);
  const { answerCard } = await import("./fsrs.ts");
  const outcome = await answerCard(
    card,
    {
      cardId: card.cardId,
      lessonId: card.lessonId,
      itemId: card.itemId,
      itemType: card.itemType,
      track: card.track,
      chapter: card.chapter,
      skills: card.skills,
    },
    correct && !shown,
    today,
    instant,
  );
  const attempt: AttemptRow = defined({
    kind: "review" as const,
    lessonId: lesson.id,
    lessonVersion: lesson.version,
    itemId: item.id,
    itemType: card.itemType,
    skills: skillsOf(lesson, item),
    correct: correct && !shown,
    ms: wholeMs(input.ms),
    choiceId: input.choiceId,
    errorM: input.errorM,
    at: instant.toISOString(),
  });

  await target.transaction(async (tx) => {
    await tx.attempts.add(attempt);
    const stored = await tx.cards.get(card.cardId);
    if (stored && stored.fsrs.lastReviewAt === card.fsrs.lastReviewAt) {
      await tx.cards.put(outcome.card);
      await tx.reviewLogs.add({ ...outcome.log, shown });
    }
    const queued = withAnswered(await tx.settings.get("queue"), today, card.cardId);
    if (queued) await tx.settings.put(queued.row);
    await recordStudyUnit("review", input.ms, tx, {
      lessonId: lesson.id,
      ...(queued ? { count: queued.count } : {}),
    });
  });
}

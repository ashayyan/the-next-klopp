// The ts-fsrs adapter (ADR 0003, ADR 0013, 06-RESEARCH Pattern 3 and 3b). The only file that imports
// ts-fsrs, and app code reaches it only through `import()` so the library stays out of the shell
// chunk (src/progress/lazy-imports.test.ts). FSRS-6 is selected explicitly (D-24); the library
// default is FSRS-7. Every date handed to the scheduler is a learner-day date (days.ts), never a real
// instant, so the 04:00 rollover decides what "a day later" means. Cards and logs are stored with ISO
// strings and `modelVersion`; the library wants Date objects, so this file converts both ways.
import { DefaultScheduler, Rating } from "ts-fsrs";
import { learnerDayDate } from "./days.ts";
import type { CardRow, ReviewLogRow } from "./schema.ts";

export const MODEL_VERSION = "FSRS-6" as const;

type Scheduler = Awaited<ReturnType<typeof create>>;

function create() {
  return DefaultScheduler({
    version: MODEL_VERSION,
    desiredRetention: 0.9,
    enableFuzz: true,
    maximumInterval: 365,
    enableShortTerm: false,
  });
}

let scheduler: Promise<Scheduler> | undefined;

/** The one scheduler of this page session. Await it before opening a Dexie transaction. */
export function getScheduler(): Promise<Scheduler> {
  scheduler ??= create();
  return scheduler;
}

/** The scheduler's own card, with Date objects. */
type LibCard = ReturnType<Scheduler["newCard"]>;
type LibLog = ReturnType<Scheduler["review"]>["revlog"];

export type StoredFsrs = CardRow["fsrs"];
export type StoredRevlog = ReviewLogRow["revlog"];

const iso = (date: Date): string => date.toISOString();

/** The learner day a card is due: `dueAt` is noon UTC of that day, so its date part is exact. */
export function dueDayOf(dueAt: Date): string {
  return dueAt.toISOString().slice(0, 10);
}

export function toStoredFsrs(card: LibCard): StoredFsrs {
  return {
    stability: card.stability,
    difficulty: card.difficulty,
    state: card.state,
    scheduleStatus: card.scheduleStatus,
    dueAt: iso(card.dueAt),
    lastReviewAt: card.lastReviewAt ? iso(card.lastReviewAt) : null,
    reps: card.reps,
    lapses: card.lapses,
    scheduledDays: card.scheduledDays,
    learningStep: card.learningStep,
  };
}

/** Rehydrate a stored card: `review()` throws on ISO strings (Pitfall 1). */
export function fromStoredFsrs(stored: StoredFsrs, cardId: string): LibCard {
  return {
    ...stored,
    cardId,
    dueAt: new Date(stored.dueAt),
    lastReviewAt: stored.lastReviewAt ? new Date(stored.lastReviewAt) : null,
  } as LibCard;
}

export function toStoredRevlog(log: LibLog): StoredRevlog {
  return {
    stability: log.stability,
    difficulty: log.difficulty,
    dueAt: iso(log.dueAt),
    lastReviewAt: log.lastReviewAt ? iso(log.lastReviewAt) : null,
    reviewTime: iso(log.reviewTime),
    scheduleStatus: log.scheduleStatus,
    rating: log.rating,
    state: log.state,
    scheduledDays: log.scheduledDays,
    learningStep: log.learningStep,
  };
}

/** The identity and tags a new card row is made from. */
export interface CardIdentity {
  cardId: string;
  lessonId: string;
  itemId: string;
  itemType: CardRow["itemType"];
  track: string;
  chapter: string;
  skills: string[];
}

export interface AnswerOutcome {
  /** The card row to write. */
  card: CardRow;
  /** The log row to write, without its auto-increment id. */
  log: Omit<ReviewLogRow, "id">;
}

/**
 * Review one card with an automatic grade: correct is Good, wrong is Again (D-26). `existing` is the
 * stored card, or undefined for a new one. `todayKey` is the learner day; `reviewedAt` the real
 * instant, kept only in the log. A learner day earlier than the last review is clamped to it, so a
 * clock that went back never makes `review()` throw (Pitfall 3).
 */
export async function answerCard(
  existing: CardRow | undefined,
  identity: CardIdentity,
  correct: boolean,
  todayKey: string,
  reviewedAt: Date,
): Promise<AnswerOutcome> {
  const s = await getScheduler();
  let at = learnerDayDate(todayKey);
  const card = existing
    ? fromStoredFsrs(existing.fsrs, existing.cardId)
    : s.newCard({ now: at, cardId: identity.cardId });
  if (card.lastReviewAt && at < card.lastReviewAt) at = card.lastReviewAt;
  const { card: next, revlog } = s.review({
    card,
    grade: correct ? Rating.Good : Rating.Again,
    now: at,
  });
  return {
    card: {
      cardId: identity.cardId,
      lessonId: identity.lessonId,
      itemId: identity.itemId,
      itemType: identity.itemType,
      track: identity.track,
      chapter: identity.chapter,
      skills: identity.skills,
      modelVersion: MODEL_VERSION,
      dueDay: dueDayOf(next.dueAt),
      fsrs: toStoredFsrs(next),
    },
    log: {
      cardId: identity.cardId,
      modelVersion: MODEL_VERSION,
      rating: revlog.rating,
      reviewedAt: iso(reviewedAt),
      learnerDay: todayKey,
      shown: false,
      revlog: toStoredRevlog(revlog),
    },
  };
}

/**
 * Chance of recall today, 0 to 1, from the whole learner days since the last review. A card with no
 * review has none to recall.
 */
export async function retrievability(row: CardRow, todayKey: string): Promise<number> {
  const s = await getScheduler();
  const card = fromStoredFsrs(row.fsrs, row.cardId);
  if (!card.lastReviewAt) return 0;
  const elapsed = Math.max(0, s.chrono.difference(card.lastReviewAt, learnerDayDate(todayKey)));
  return s.model.forgettingCurve(card, elapsed);
}

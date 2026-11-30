// `/review` (06-UI-SPEC "Review /review", D-24 to D-30): today's capped queue, one card and one
// decision at a time. The loader reads (or builds) the learner day's snapshot of the queue, so
// "Card 4 of 12 today" never shrinks as cards are answered. "Stop for today" is always on screen. The
// page never shows how many cards were left out by the cap: it only knows today's queue (n).
import { useMemo, useRef, useState } from "react";
import { type LoaderFunctionArgs, useLoaderData, useNavigate } from "react-router";
import {
  conceptSummaries,
  type LessonEntry,
  lessons,
  loadLessons,
  order,
} from "../../content/lessons.ts";
import { nextAction } from "../../content/nextAction.ts";
import type { AnswerReport } from "../../interactions/types.ts";
import { recordReview } from "../../progress/answers.ts";
import { finishedLessonIds } from "../../progress/lessonProgress.ts";
import { clampLimit, todayQueue } from "../../progress/queue.ts";
import type { CardRow } from "../../progress/schema.ts";
import { getSetting } from "../../progress/settings.ts";
import { Link } from "../../ui/Link.tsx";
import { AppBar } from "../../ui/shell/AppBar.tsx";
import { ShellFooter } from "../../ui/shell/ShellFooter.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";
import { SHELL_H1, SHELL_MAIN } from "../tracks/layout.tsx";
import { ReviewCard } from "./ReviewCard.tsx";
import { type NextStep, ReviewDone, type ReviewEnd } from "./ReviewDone.tsx";

export const STOP_FOR_TODAY = "Stop for today";

/**
 * What the loader hands the page: today's queue, the full specs of the lessons its cards come from
 * (each lesson's own chunk, loaded only for the cards in the queue) and the lessons finished (for
 * the next step).
 */
export interface ReviewData {
  cards: CardRow[];
  lessons: LessonEntry[];
  answered: string[];
  finished: string[];
}

/** `?limit=3`: a whole number from 1 to 30; anything else means no limit. */
export function limitOf(search: string): number | undefined {
  const raw = new URLSearchParams(search).get("limit");
  if (raw === null || !/^\d{1,3}$/.test(raw)) return undefined;
  return clampLimit(Number(raw));
}

/**
 * Reads today's queue before the first render. A failed store read is an empty queue. A lesson spec
 * chunk that fails to load (network drop, stale chunk after a deploy) rejects, so the route error
 * boundary can say so and offer "Reload page" instead of claiming nothing is due (WR-B-03).
 */
export async function loader({ request }: LoaderFunctionArgs): Promise<ReviewData> {
  const limit = limitOf(new URL(request.url).search);
  let queue: Awaited<ReturnType<typeof todayQueue>>;
  let finished: Set<string>;
  try {
    const [cap, done] = await Promise.all([getSetting("reviewCap"), finishedLessonIds()]);
    finished = new Set(done);
    queue = await todayQueue({ cap, ...(limit === undefined ? {} : { limit }) });
  } catch {
    return { cards: [], lessons: [], answered: [], finished: [] };
  }
  const specs = await loadLessons(queue.cards.map((card) => card.lessonId));
  return {
    cards: queue.cards,
    lessons: specs,
    answered: queue.answered,
    finished: [...finished],
  };
}

/** The lesson to start after the session: the next shipped lesson whose prerequisites are done. */
function nextStep(finished: readonly string[]): NextStep | null {
  const next = nextAction(lessons, order, new Set(finished), conceptSummaries);
  return next ? { id: next.lesson.id, title: next.lesson.title } : null;
}

export default function ReviewPage() {
  const data = useLoaderData() as ReviewData;
  const navigate = useNavigate();
  const heading = useRef<HTMLHeadingElement>(null);
  const visit = useRef(new Map<string, unknown>());

  // A card whose lesson or item is not in this build was already left out by the queue.
  const entries = useMemo(() => {
    const byId = new Map(data.lessons.map((lesson) => [lesson.id, lesson]));
    return data.cards.flatMap((card) => {
      const lesson = byId.get(card.lessonId);
      const item = lesson?.quiz.find((q) => q.id === card.itemId);
      return lesson && item ? [{ card, lesson, item }] : [];
    });
  }, [data.cards, data.lessons]);
  const total = entries.length;
  const [answered, setAnswered] = useState(() => new Set(data.answered));
  const [index, setIndex] = useState(() => {
    const first = entries.findIndex((e) => !data.answered.includes(e.card.cardId));
    return first < 0 ? total : first;
  });
  const [moved, setMoved] = useState(false);
  const [stopped, setStopped] = useState(false);

  const answeredCount = entries.filter((e) => answered.has(e.card.cardId)).length;
  const end: ReviewEnd | null =
    total === 0 ? "empty" : stopped ? "stopped" : index >= total ? "done" : null;
  usePageTitle(end === "empty" ? "No reviews today" : end ? "Done for today" : "Today’s reviews", {
    heading,
  });

  const stop = () => {
    // Nothing was answered, so nothing was skipped and nothing is said.
    if (answeredCount === 0) navigate("/");
    else setStopped(true);
  };

  const entry = end === null ? entries[index] : undefined;
  const answer = (report: AnswerReport) => {
    if (!entry) return;
    setAnswered((prev) => new Set(prev).add(entry.card.cardId));
    // Fire and forget: a failed store never stops a review.
    recordReview({
      card: entry.card,
      item: entry.item,
      lesson: entry.lesson,
      correct: report.correct,
      shown: report.shown === true,
      ms: report.ms,
      ...(report.choiceId === undefined ? {} : { choiceId: report.choiceId }),
      ...(report.errorM === undefined ? {} : { errorM: report.errorM }),
    }).catch(() => undefined);
  };

  return (
    <>
      <AppBar />
      <main id="content" tabIndex={-1} className={SHELL_MAIN}>
        <div className="mx-auto max-w-180">
          {end ? (
            <ReviewDone
              end={end}
              count={end === "stopped" ? answeredCount : total}
              next={nextStep(data.finished)}
              headingRef={heading}
            />
          ) : entry ? (
            <>
              <h1 ref={heading} tabIndex={-1} className={SHELL_H1}>
                Today’s reviews
              </h1>
              <div className="mt-6 flex items-center justify-between gap-4">
                <p data-review-position className="text-label">
                  {`Card ${index + 1} of ${total} today`}
                </p>
                <Link
                  variant="standalone"
                  href="/"
                  onClick={(event) => {
                    event.preventDefault();
                    stop();
                  }}
                >
                  {STOP_FOR_TODAY}
                </Link>
              </div>
              <p data-review-announce aria-live="polite" className="sr-only">
                {`Card ${index + 1} of ${total} today: ${entry.item.question}`}
              </p>
              <div className="mt-4">
                <ReviewCard
                  key={entry.card.cardId}
                  card={entry.card}
                  lesson={entry.lesson}
                  item={entry.item}
                  last={index === total - 1}
                  focusQuestion={moved}
                  visit={visit.current}
                  onAnswer={answer}
                  onNext={() => {
                    setMoved(true);
                    setIndex(index + 1);
                  }}
                />
              </div>
            </>
          ) : null}
        </div>
      </main>
      <ShellFooter />
    </>
  );
}

// `/session` (06-UI-SPEC "Short session", D-35 to D-37): the one-tap low-energy session of about four
// minutes. What it holds is picked once, when the route opens (D-36): up to 6 due cards, else one
// low-effort lesson, else up to 4 early reviews. The cards go through `ReviewCard`, so an answer here
// is a normal review. The page never shows a clock, a minutes bar or a count of what is left: only
// "Card i of n". "That’s enough" is on screen all the time, and it ends the session like finishing
// does, on `/session?end=1`, where the day is counted in full whatever was done (D-37).
//
// Loading and failure: the loader reads the store before the first render, so there is no loading
// state; a failed read is "nothing to offer", which has its own calm page with a way home.
import { type ReactNode, useMemo, useRef } from "react";
import { type LoaderFunctionArgs, useLoaderData, useNavigate } from "react-router";
import { useStore } from "zustand";
import { nextLesson } from "../../content/homeAction.ts";
import {
  conceptSummaries,
  findLesson,
  type LessonEntry,
  lessons,
  loadLessons,
  order,
} from "../../content/lessons.ts";
import { SESSION_END_HREF as END_HREF, THAT_IS_ENOUGH } from "../../content/runtime/ResumeNote.tsx";
import type { AnswerReport } from "../../interactions/types.ts";
import { recordReview } from "../../progress/answers.ts";
import { now } from "../../progress/clock.ts";
import { dayKey } from "../../progress/days.ts";
import { dueToday, inBuild } from "../../progress/dueCards.ts";
import { finishedLessonIds } from "../../progress/lessonProgress.ts";
import type { CardRow } from "../../progress/schema.ts";
import { type Scored, sessionContent } from "../../progress/session.ts";
import {
  markAnswered,
  nextCard,
  sessionRunner,
  startSession,
} from "../../progress/sessionRunner.ts";
import { getProgressStore } from "../../progress/store.ts";
import { Button } from "../../ui/Button.tsx";
import { Link } from "../../ui/Link.tsx";
import { AppBar } from "../../ui/shell/AppBar.tsx";
import { inAppClick } from "../../ui/shell/Breadcrumb.tsx";
import { ShellFooter } from "../../ui/shell/ShellFooter.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";
import { ReviewCard } from "../review/ReviewCard.tsx";
import { SHELL_H1, SHELL_MAIN } from "../tracks/layout.tsx";
import { SESSION_DONE_HEADING, SessionEnd } from "./SessionEnd.tsx";

export const EMPTY_HEADING = "Nothing for a short session yet";
export const EMPTY_BODY = "Finish one lesson and its questions make a short session.";

/** What the loader hands the page. */
export type SessionData =
  | { mode: "end" }
  | { mode: "empty" }
  | { mode: "lesson"; lessonId: string; title: string; minutes: number }
  | { mode: "cards"; cards: CardRow[]; lessons: LessonEntry[] };

/** The cards of the build that a lesson and item exist for, scored by chance of recall today. */
async function scoredCards(cards: readonly CardRow[], today: string): Promise<Map<string, number>> {
  const { retrievability } = await import("../../progress/fsrs.ts");
  const scores = new Map<string, number>();
  for (const card of cards) {
    try {
      const r = await retrievability(card, today);
      if (Number.isFinite(r)) scores.set(card.cardId, r);
    } catch {
      // A card with an unreadable state is left out (T-06-34).
    }
  }
  return scores;
}

/**
 * Picks what the session holds (D-36) and starts the runner. `?end=1` is the end view and starts
 * nothing. A failed store read is "nothing to offer"; a lesson spec chunk that fails to load rejects.
 */
export async function loader({ request }: LoaderFunctionArgs): Promise<SessionData> {
  if (new URL(request.url).searchParams.get("end") === "1") return { mode: "end" };
  let chunkFailure: unknown = null;
  let specs: LessonEntry[];
  try {
    const store = await getProgressStore();
    const today = dayKey(now());
    const shown = (await store.cards.toArray()).filter((card) => inBuild(card, lessons));
    const scores = await scoredCards(shown, today);
    const scored = (cards: readonly CardRow[]): Scored[] =>
      cards.flatMap((card) => {
        const r = scores.get(card.cardId);
        return r === undefined ? [] : [{ id: card.cardId, r }];
      });
    const due = dueToday(shown, today);
    const next = nextLesson({ lessons, order, conceptSummaries }, await finishedLessonIds());
    const content = sessionContent({
      due: scored(due),
      nextLesson: next
        ? { id: next.lesson.id, effort: next.lesson.effort, durationMin: next.lesson.durationMin }
        : null,
      learned: scored(shown.filter((card) => card.dueDay > today)),
    });
    if (content === null) return { mode: "empty" };
    if (content.kind === "lesson") {
      const lesson = findLesson(content.lessonId);
      if (!lesson) return { mode: "empty" };
      startSession([]);
      return {
        mode: "lesson",
        lessonId: lesson.id,
        title: lesson.title,
        minutes: lesson.durationMin,
      };
    }
    const byId = new Map(shown.map((card) => [card.cardId, card]));
    const cards = content.ids.flatMap((id) => {
      const card = byId.get(id);
      return card ? [card] : [];
    });
    if (cards.length === 0) return { mode: "empty" };
    // The full specs of the cards' lessons only, each its own chunk (07-19 gap closure). A chunk that
    // fails to load is not "nothing to offer": it reaches the route error boundary (WR-B-03).
    try {
      specs = await loadLessons(cards.map((card) => card.lessonId));
    } catch (error) {
      chunkFailure = error;
      throw error;
    }
    startSession(cards.map((card) => card.cardId));
    return { mode: "cards", cards, lessons: specs };
  } catch (error) {
    if (chunkFailure !== null && error === chunkFailure) throw error;
    return { mode: "empty" };
  }
}

const BACK_BUTTON = "h-auto w-full whitespace-normal py-2 text-center min-[480px]:w-auto";

/** The standalone "That’s enough" link; a plain click ends the session in place, a modified click is the browser's. */
function EnoughLink() {
  const navigate = useNavigate();
  return (
    <Link
      variant="standalone"
      href={END_HREF}
      onClick={inAppClick(navigate, END_HREF)}
      data-enough=""
    >
      {THAT_IS_ENOUGH}
    </Link>
  );
}

export default function SessionPage() {
  const data = useLoaderData() as SessionData;
  const navigate = useNavigate();
  const heading = useRef<HTMLHeadingElement>(null);
  const visit = useRef(new Map<string, unknown>());
  const index = useStore(sessionRunner, (s) => s.index);
  const moved = index > 0;

  // A card whose lesson or item is not in this build was already left out by the loader.
  const entries = useMemo(
    () =>
      data.mode === "cards"
        ? data.cards.flatMap((card) => {
            const lesson = data.lessons.find((l) => l.id === card.lessonId);
            const item = lesson?.quiz.find((q) => q.id === card.itemId);
            return lesson && item ? [{ card, lesson, item }] : [];
          })
        : [],
    [data],
  );
  const total = entries.length;
  const entry = data.mode === "cards" ? entries[index] : undefined;

  const title = data.mode === "end" ? SESSION_DONE_HEADING : "Short session";
  usePageTitle(title, { heading });

  const end = () => navigate(END_HREF, { replace: true });
  const answer = (report: AnswerReport) => {
    if (!entry) return;
    markAnswered();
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

  let body: ReactNode;
  if (data.mode === "end") {
    body = <SessionEnd headingRef={heading} />;
  } else if (data.mode === "empty" || (data.mode === "cards" && total === 0)) {
    body = (
      <div data-session-empty="" className="flex flex-col gap-4">
        <h1 ref={heading} tabIndex={-1} className={SHELL_H1}>
          {EMPTY_HEADING}
        </h1>
        <p className="max-w-[65ch] text-body">{EMPTY_BODY}</p>
        <div className="mt-2">
          <Button variant="primary" className={BACK_BUTTON} onClick={() => navigate("/")}>
            Back to home
          </Button>
        </div>
      </div>
    );
  } else if (data.mode === "lesson") {
    body = (
      <>
        <h1 ref={heading} tabIndex={-1} className={SHELL_H1}>
          Short session
        </h1>
        <div data-session-intro="" className="mt-6 flex flex-col gap-4">
          <p className="max-w-[65ch] break-words text-body">
            {`One short lesson: “${data.title}”, about ${data.minutes} min.`}
          </p>
          <div className="mt-2">
            <Button
              variant="primary"
              className={BACK_BUTTON}
              onClick={() => navigate(`/learn/${data.lessonId}?session=short`)}
            >
              {`Start: ${data.title}`}
            </Button>
          </div>
          {/* Below the one thing to do, so the exit is not read before the task (06-UI review fix 3). */}
          <div data-session-exit="" className="self-start">
            <EnoughLink />
          </div>
        </div>
      </>
    );
  } else if (entry) {
    body = (
      <>
        <h1 ref={heading} tabIndex={-1} className={SHELL_H1}>
          Short session
        </h1>
        <div className="mt-6 flex items-center justify-between gap-4">
          <p data-session-position="" className="text-label">
            {`Card ${index + 1} of ${total}`}
          </p>
          <EnoughLink />
        </div>
        <p data-session-announce="" aria-live="polite" className="sr-only">
          {`Card ${index + 1} of ${total}: ${entry.item.question}`}
        </p>
        <div className="mt-4">
          <ReviewCard
            key={entry.card.cardId}
            card={entry.card}
            lesson={entry.lesson}
            item={entry.item}
            // The last card also reads "Next card": it leads to the end view, which says the rest.
            last={false}
            focusQuestion={moved}
            visit={visit.current}
            onAnswer={answer}
            onNext={() => {
              if (index + 1 >= total) end();
              else nextCard();
            }}
          />
        </div>
      </>
    );
  } else {
    // The runner moved past the last card: the end view is already on its way.
    body = null;
  }

  return (
    <>
      <AppBar />
      <main id="content" tabIndex={-1} className={SHELL_MAIN}>
        <div className="mx-auto max-w-180">{body}</div>
      </main>
      <ShellFooter />
    </>
  );
}

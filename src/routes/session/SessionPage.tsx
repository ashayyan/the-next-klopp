// `/session` (06-UI-SPEC "Short session", D-35 to D-37): the one-tap low-energy session of about four
// minutes. What it holds is picked once, when the route opens (D-36): up to 6 due cards, else one
// clip (08-31, WG-03: the next unplayed one, else the one played longest ago), else one low-effort
// lesson, else up to 4 early reviews. The cards go through `ReviewCard`, so an answer here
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
import { SESSION_END_HREF as END_HREF } from "../../content/runtime/ResumeNote.tsx";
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
import { AppBar } from "../../ui/shell/AppBar.tsx";
import { ShellFooter } from "../../ui/shell/ShellFooter.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";
import {
  loadMissions,
  type MissionEntry,
  missionById,
  sessionClipIds,
} from "../../watch-gym/missions.ts";
import { lastPlayedClips } from "../../watch-gym/played.ts";
import { nextClip } from "../../watch-gym/select.ts";
import { WatchGymPlayer } from "../../watch-gym/WatchGymPlayer.tsx";
import { ReviewCard } from "../review/ReviewCard.tsx";
import { SHELL_H1, SHELL_MAIN } from "../tracks/layout.tsx";
import { EnoughLink } from "./EnoughLink.tsx";
import { SESSION_DONE_HEADING, SessionEnd } from "./SessionEnd.tsx";

export const EMPTY_HEADING = "Nothing for a short session yet";
export const EMPTY_BODY = "Finish one lesson and its questions make a short session.";

/** What the loader hands the page. */
export type SessionData =
  | { mode: "end" }
  | { mode: "empty" }
  | { mode: "clip"; mission: MissionEntry; lastPlayed: Record<string, string> }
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
    // Which clip a session would play: read only when no card can be offered (a scorable due card
    // always wins, D-36). Due cards whose state cannot be scored are not offered, so they do not
    // count here: the clip rotates by what was played, as Home's offer does (WR-06).
    const clipIds = sessionClipIds();
    const offered = scored(due);
    const lastPlayed = offered.length === 0 && clipIds.length > 0 ? await lastPlayedClips() : {};
    const clip = nextClip(clipIds, new Map(Object.entries(lastPlayed)));
    const next = nextLesson({ lessons, order, conceptSummaries }, await finishedLessonIds());
    const content = sessionContent({
      due: offered,
      nextClip: clip,
      nextLesson: next
        ? { id: next.lesson.id, effort: next.lesson.effort, durationMin: next.lesson.durationMin }
        : null,
      learned: scored(shown.filter((card) => card.dueDay > today)),
    });
    if (content === null) return { mode: "empty" };
    if (content.kind === "clip") {
      // The mission chunk is lazy; one that fails to load reaches the route error boundary, like a
      // lesson chunk (it is not "nothing to offer").
      try {
        const mission = missionById(await loadMissions(), content.missionId);
        if (!mission) return { mode: "empty" };
        startSession([]);
        return { mode: "clip", mission, lastPlayed };
      } catch (error) {
        chunkFailure = error;
        throw error;
      }
    }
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
  } else if (data.mode === "clip") {
    // One clip is the whole session (D-36). "That’s enough" stays on screen all the time; no clock,
    // no count. "Finish the session" and "One more clip" come with the reveal (the player's session mode).
    body = (
      <>
        <h1 ref={heading} tabIndex={-1} className={SHELL_H1}>
          Short session
        </h1>
        <div
          data-session-clip=""
          data-mission={data.mission.id}
          className="mt-6 flex flex-col gap-4"
        >
          <div className="self-end">
            <EnoughLink />
          </div>
          <WatchGymPlayer
            key={data.mission.id}
            mission={data.mission}
            mode="session"
            lastPlayed={new Map(Object.entries(data.lastPlayed))}
            onFinish={end}
            onAnother={(id) => navigate(`/watch-gym/${id}?low=1`)}
          />
        </div>
      </>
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
        {/* The clip needs the Watch Gym player's width; every other session view reads in 720 px. */}
        <div className={data.mode === "clip" ? "max-w-320" : "mx-auto max-w-180"}>{body}</div>
      </main>
      <ShellFooter />
    </>
  );
}

// The calm ends of a review session (06-UI-SPEC "Done for today", "Stopped", "Nothing due"): one
// `h1`, one line, one primary next step. No "keep going", no tomorrow's cards, no count of what is
// left over (D-30, D-40). The line counts only the cards of today's queue (n) or the cards answered
// before stopping (k).
import type { RefObject } from "react";
import { useNavigate } from "react-router";
import { Button } from "../../ui/Button.tsx";
import { Link } from "../../ui/Link.tsx";
import { inAppClick } from "../../ui/shell/Breadcrumb.tsx";
import { SHELL_H1 } from "../tracks/layout.tsx";

export type ReviewEnd = "done" | "stopped" | "empty";

/** The lesson the learner could start next, or null when this build has none. */
export interface NextStep {
  id: string;
  title: string;
}

export const DONE_HEADING = "Done for today";
export const EMPTY_HEADING = "No reviews today";
export const EMPTY_BODY = "Cards come back on the day they help most, and none is due today.";
export const BACK_TO_HOME = "Back to home";
/** The quiet next step under an empty queue: somewhere to go when no card is due (06-UI review fix 3). */
export const BROWSE_TRACKS = "Browse the tracks";
export const TRACKS_HREF = "/tracks";

const cards = (count: number): string => (count === 1 ? "1 card" : `${count} cards`);

/** The heading and the one line of an ending; `count` is n for "done" and k for "stopped". */
export function endCopy(end: ReviewEnd, count: number): { heading: string; body: string } {
  if (end === "empty") return { heading: EMPTY_HEADING, body: EMPTY_BODY };
  if (end === "stopped") {
    return {
      heading: DONE_HEADING,
      body: `You stopped after ${cards(count)}. That counts as a day learned.`,
    };
  }
  return {
    heading: DONE_HEADING,
    body: `${cards(count)} today. ${count === 1 ? "It comes" : "Each one comes"} back on the day it helps most.`,
  };
}

export interface ReviewDoneProps {
  end: ReviewEnd;
  count: number;
  next: NextStep | null;
  headingRef: RefObject<HTMLHeadingElement | null>;
}

export function ReviewDone({ end, count, next, headingRef }: ReviewDoneProps) {
  const navigate = useNavigate();
  const copy = endCopy(end, count);
  return (
    <div data-review-end={end} className="flex flex-col gap-4">
      <h1 ref={headingRef} tabIndex={-1} className={SHELL_H1}>
        {copy.heading}
      </h1>
      <p className="max-w-[65ch] text-body">{copy.body}</p>
      <div className="mt-2">
        <Button
          variant="primary"
          className="h-auto w-full whitespace-normal py-2 text-center min-[480px]:w-auto"
          onClick={() => navigate(next ? `/learn/${next.id}` : "/")}
        >
          {next ? `Start: ${next.title}` : BACK_TO_HOME}
        </Button>
      </div>
      {end === "empty" ? (
        <Link
          variant="standalone"
          href={TRACKS_HREF}
          onClick={inAppClick(navigate, TRACKS_HREF)}
          data-review-tracks=""
          className="self-start"
        >
          {BROWSE_TRACKS}
        </Link>
      ) : null}
    </div>
  );
}

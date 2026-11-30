// The lesson-complete view (05-UI-SPEC "Lesson complete"): shown after "Finish lesson", not a URL
// state and nothing stored. One calm line and one next step; no score, no praise, no count.
import { useCallback } from "react";
import { useNavigate } from "react-router";
import { Button } from "../../ui/Button.tsx";
import { Link } from "../../ui/Link.tsx";
import { inAppClick } from "../../ui/shell/Breadcrumb.tsx";

const HEADING =
  "font-display text-heading [font-stretch:var(--font-display-stretch)] focus:outline-none";

/** The line for a lesson whose lock-in questions all opt out of reviews (UI-SPEC "Tour"). */
export const REVIEW_FREE_LINE =
  "These questions stay in this lesson; they don’t join your reviews.";

/**
 * The one muted line about reviews (D-27): the new questions on a first finish, a reminder after a
 * replay, nothing when the lesson has no lock-in question. No score and no count of right answers.
 */
export function reviewLineFor(
  created: number,
  cardsBefore: number,
  reviewFree = false,
): string | null {
  // Every lock-in question of the lesson stays in the lesson (`review: false`, D-13).
  if (reviewFree) return REVIEW_FREE_LINE;
  if (created > 0) {
    return created === 1
      ? "1 question from this lesson joins your reviews, starting tomorrow."
      : `${created} questions from this lesson join your reviews, starting tomorrow.`;
  }
  return cardsBefore > 0 ? "Its questions are already in your reviews." : null;
}

export interface LessonCompleteProps {
  title: string;
  /** The next lesson in the study order, or null (then "Browse the tracks"). */
  next: { id: string; title: string } | null;
  trackTitle: string;
  letter: string;
  /** The chapter page of the finished lesson's part. */
  chapterHref: string;
  /** The review line, or null for none. */
  reviewLine?: string | null;
  className?: string;
}

export function LessonComplete({
  title,
  next,
  trackTitle,
  letter,
  chapterHref,
  reviewLine = null,
  className,
}: LessonCompleteProps) {
  const navigate = useNavigate();
  // The heading takes focus when the view appears, so the screen reader reads it first.
  const focusOnMount = useCallback((el: HTMLHeadingElement | null) => {
    el?.focus({ preventScroll: true });
  }, []);
  return (
    <section
      data-lesson-complete
      aria-labelledby="lesson-complete-heading"
      className={`flex flex-col gap-4${className ? ` ${className}` : ""}`}
    >
      <h2 id="lesson-complete-heading" ref={focusOnMount} tabIndex={-1} className={HEADING}>
        Lesson finished
      </h2>
      <p className="max-w-prose text-body">{`You finished “${title}”.`}</p>
      {reviewLine ? (
        <p data-review-line className="max-w-prose text-label text-ink-muted">
          {reviewLine}
        </p>
      ) : null}
      <div className="flex flex-col items-start gap-2 pt-2">
        {next ? (
          <>
            <Button variant="primary" onClick={() => navigate(`/learn/${next.id}`)}>
              {`Start: ${next.title}`}
            </Button>
            <Link
              variant="standalone"
              href={chapterHref}
              onClick={inAppClick(navigate, chapterHref)}
            >
              {`Back to ${trackTitle}, part ${letter}`}
            </Link>
          </>
        ) : (
          <Button variant="primary" onClick={() => navigate("/tracks")}>
            Browse the tracks
          </Button>
        )}
      </div>
    </section>
  );
}

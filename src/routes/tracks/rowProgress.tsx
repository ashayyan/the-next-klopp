// What a lesson row of the chapter page and the Tracks fixtures group adds for progress (06-17,
// PROG-03, 06-UI-SPEC "Tracks and chapter lists"): the done Badge "Finished" or the neutral Badge
// "In progress" after "About {n} min", and for a lesson with review cards the words "{s} of {c} cards
// secure" with the compact ring at the row end. A lesson that was not started adds nothing.
import type { ReactNode } from "react";
import { reviewQuestions } from "../../content/lockIn.ts";
import { type ListProgress, lessonRowProgress } from "../../progress/listProgress.ts";
import { Badge } from "../../ui/lesson/Badge.tsx";
import { ProgressRing } from "../../ui/lesson/ProgressRing.tsx";

/** The fields of a lesson entry a row reads. */
export interface RowLesson {
  id: string;
  steps: Parameters<typeof reviewQuestions>[0]["steps"];
  quiz: Parameters<typeof reviewQuestions>[0]["quiz"];
}

/** The words beside the ring, and the ring's name. */
export function cardsSecureText(s: number, c: number): string {
  return `${s} of ${c} cards secure`;
}

/** The nodes a row adds: `badges` go after the meta text, `trailing` is the ring at the row end. */
export function lessonRowExtras(
  lesson: RowLesson,
  progress: ListProgress,
): { badges: ReactNode; trailing: ReactNode } {
  const row = lessonRowProgress({ id: lesson.id, lockIn: reviewQuestions(lesson) }, progress);
  if (row.status === "none") return { badges: null, trailing: null };
  const badge =
    row.status === "finished" ? (
      <Badge kind="done">Finished</Badge>
    ) : (
      <Badge kind="neutral">In progress</Badge>
    );
  if (!row.counts) return { badges: badge, trailing: null };
  const text = cardsSecureText(row.counts.s, row.counts.c);
  return {
    badges: (
      <>
        {badge}
        {/* The ring below carries the same words as its name, so assistive technology reads them once. */}
        <span data-cards-secure aria-hidden="true">
          {text}
        </span>
      </>
    ),
    trailing: (
      <ProgressRing compact hideLabel value={row.counts.s} max={row.counts.c} label={text} />
    ),
  };
}

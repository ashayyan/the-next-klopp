// One chapter of a track on its part page (08-10, D-02, D-04, 08-UI-SPEC "Track 1 part page with
// chapters"): an `h2` "Chapter {n}: {title}", a muted line "{k} lessons, about {m} min." and the
// lesson rows in chapters.json order. A chapter with no shipped lesson is the rolling-release
// placeholder: its `h2` with the neutral "Coming next" badge and no rows; it never counts down or
// promises a date. Sections are lists, never cards: 32 px apart with a 1 px rule between them.
import type { ChapterEntry } from "../../content/chapters.ts";
import type { LessonSummary } from "../../content/lessons.ts";
import { plural } from "../../content/plural.ts";
import { finishedSet, type ListProgress } from "../../progress/listProgress.ts";
import { Badge } from "../../ui/lesson/Badge.tsx";
import { RowList } from "../../ui/shell/ListRow.tsx";
import { LessonRow } from "./LessonRow.tsx";
import { WrapRow } from "./WrapRow.tsx";

const H2 =
  "min-w-0 [overflow-wrap:anywhere] font-display text-heading [font-stretch:var(--font-display-stretch)] focus:outline-none";

export interface ChapterSectionProps {
  chapter: Pick<ChapterEntry, "id" | "number" | "title">;
  /** The chapter's lessons in chapters.json order; empty for the "Coming next" placeholder. */
  rows: readonly LessonSummary[];
  progress: ListProgress;
  /** The first section has no rule above it. */
  first: boolean;
  /** The chapter's wrap-up row (08-22): where it opens and whether it is finished; absent when the build has none. */
  wrap?: { href: string; done: boolean };
}

export function ChapterSection({ chapter, rows, progress, first, wrap }: ChapterSectionProps) {
  const minutes = rows.reduce((sum, lesson) => sum + lesson.durationMin, 0);
  const headingId = `chapter-${chapter.id}`;
  const finished = finishedSet(progress);
  const lessonsDone = rows.every((lesson) => finished.has(lesson.id));
  return (
    <section
      aria-labelledby={headingId}
      data-chapter={chapter.id}
      className={first ? "" : "mt-8 border-t border-control-border pt-8"}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 id={headingId} className={H2}>{`Chapter ${chapter.number}: ${chapter.title}`}</h2>
        {rows.length === 0 ? <Badge kind="neutral">Coming next</Badge> : null}
      </div>
      {rows.length > 0 ? (
        <>
          <p className="mt-1 text-ink-muted text-label">
            {`${plural(rows.length, "lesson", "lessons")}, about ${minutes} min.`}
          </p>
          <div className="mt-2">
            <RowList label={`Lessons in chapter ${chapter.number}`}>
              {rows.map((lesson) => (
                <LessonRow key={lesson.id} lesson={lesson} progress={progress} />
              ))}
            </RowList>
          </div>
          {wrap ? (
            <WrapRow
              chapterNumber={chapter.number}
              chapterTitle={chapter.title}
              href={wrap.href}
              done={wrap.done}
              lessonsDone={lessonsDone}
            />
          ) : null}
        </>
      ) : null}
    </section>
  );
}
